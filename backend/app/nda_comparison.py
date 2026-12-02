"""Compare a small set of NDA terms when their source wording is explicit."""

import re

import pymupdf as fitz

from app.schemas import ReportCitation
from pydantic import BaseModel, Field

from app.nda_inspection import KeyFact, extract_facts


NUMBER_WORDS = dict(zip(
    "one two three four five six seven eight nine ten eleven twelve".split(),
    range(1, 13),
    strict=True,
))
AMOUNT = r"\d+(?:\.\d+)?|" + "|".join(NUMBER_WORDS)
OBLIGATION = r"(?:these|the|such|confidentiality|non[- ]disclosure|the confidentiality) (?:obligations|duties)"
DURATION = re.compile(
    rf"^(?P<subject>{OBLIGATION}) (?:shall |will )?(?:continue|remain in effect|last) for "
    rf"(?P<amount>{AMOUNT}) (?P<unit>years?|months?|days?)"
    r"(?: (?P<start>from (?:the )?(?:date of disclosure|effective date|date of termination)"
    r"|after (?:the )?(?:date of disclosure|effective date|termination)))?\.?$",
    re.IGNORECASE,
)
DURATION_HEADING = re.compile(
    r"^(?:\d+(?:\.\d+)*[.)]?\s+)?(?:duration|term of confidentiality|confidentiality period)\s*:?\s*$",
    re.IGNORECASE,
)
# Detect other explicit durations that the narrow pattern cannot interpret.
OTHER_DURATION = re.compile(
    r"\b(?:obligations?|duties|confidentiality|non[- ]disclosure)\b.*"
    r"\b(?:lasts?|remain(?:s)? in effect|continue[sd]?|survive[sd]?|"
    r"period of|indefinitel?y?)\b|\bin perpetuity\b", re.IGNORECASE,
)
SCHEDULE_REF = re.compile(
    r"\b(?:set out in|as described in|pursuant to|see)\s+Schedule\s+([A-Za-z0-9]+)\b",
    re.IGNORECASE,
)
SCHEDULE_HEADING = re.compile(r"^Schedule\s+([A-Za-z0-9]+)(?:$|\s*[:–—-]\s*.+$)", re.IGNORECASE)
START_BASES = {
    "date of disclosure": "Date of disclosure",
    "effective date": "Effective date",
    "date of termination": "Termination",
    "termination": "Termination",
}


class ComparisonField(BaseModel):
    value: str | None = None
    citation: ReportCitation | None = None
    note: str | None = None


class ComparisonFields(BaseModel):
    duration: ComparisonField
    start: ComparisonField
    schedule: ComparisonField
    facts: list[KeyFact] = Field(default_factory=list)


class RevisionComparisonResult(BaseModel):
    original: ComparisonFields
    revised: ComparisonFields


def clean(text: str) -> str:
    return " ".join(text.split())


def cite(page: fitz.Page, sentence: str, key: str) -> ReportCitation:
    hits = page.search_for(sentence)
    bbox = list(hits[0]) if len(hits) == 1 else None
    return ReportCitation(id=key, text=sentence, page=page.number + 1, bbox=bbox)


def extract_comparison_fields(pdf: fitz.Document, facts: list[KeyFact] | None = None) -> ComparisonFields:
    """Find explicit durations, timing triggers and schedule references with quotes."""
    durations: list[tuple[str, str | None, ReportCitation]] = []
    competing_duration = False
    schedules: dict[str, ReportCitation] = {}
    schedule_headings: set[str] = set()
    unreadable = False
    for page in pdf:
        text = page.get_text(sort=True)
        if not text.strip():
            unreadable = True
            continue
        in_duration = False
        # Keep the nearest numbered heading while reading text blocks. A generic
        # phrase such as "These obligations" alone could refer to anything.
        for block in page.get_text("blocks", sort=True):
            if block[6] != 0:
                continue
            raw_lines = [clean(line) for line in block[4].splitlines() if line.strip()]
            if not raw_lines:
                continue
            if re.match(r"^\d+[.)]\s+\D", raw_lines[0]) or DURATION_HEADING.fullmatch(raw_lines[0]):
                in_duration = bool(DURATION_HEADING.fullmatch(raw_lines[0]))
                raw_lines = raw_lines[1:]
            for line in raw_lines:
                heading = SCHEDULE_HEADING.fullmatch(line)
                if heading:
                    schedule_headings.add(heading[1].upper())
            if not raw_lines:
                continue
            for sentence in re.split(r"(?<=[.!?])\s+(?=[A-Z])", " ".join(raw_lines)):
                match = DURATION.fullmatch(sentence)
                if match and (in_duration or "confidentiality" in match["subject"].lower() or "disclosure" in match["subject"].lower()):
                    amount = NUMBER_WORDS.get(match["amount"].lower(), match["amount"])
                    unit = match["unit"].lower().rstrip("s")
                    value = f"{amount} {unit}{'' if str(amount) == '1' else 's'}"
                    trigger = match["start"]
                    start = None
                    if trigger:
                        relation, basis = trigger.lower().split(" ", 1)
                        start = START_BASES[basis.removeprefix("the ")]
                        if relation == "after":
                            start = f"After {start.lower()}"
                    durations.append((value, start, cite(page, sentence, "duration")))
                elif OTHER_DURATION.search(sentence) and (
                    in_duration or re.search(r"\b(?:confidentiality|non[- ]disclosure) (?:obligations?|duties)\b", sentence, re.IGNORECASE)
                ):
                    competing_duration = True
                for reference in SCHEDULE_REF.finditer(sentence):
                    schedule_id = reference[1].upper()
                    schedules.setdefault(schedule_id, cite(page, sentence, "schedule"))

    distinct = {(value, start) for value, start, _ in durations}
    if len(distinct) != 1 or competing_duration:
        message = "More than one duration may apply." if len(distinct) > 1 or (durations and competing_duration) else "No duration in the supported wording was found."
        duration = ComparisonField(note=message)
        start = ComparisonField(note="Confirm the starting event in the source agreement.")
    else:
        value, trigger, citation = durations[0]
        duration = ComparisonField(value=value, citation=citation)
        start = ComparisonField(
            value=trigger, citation=citation,
            note=None if trigger else "The starting event could not be identified in this wording.",
        )

    if len(schedules) == 1:
        schedule_id, citation = next(iter(schedules.items()))
        attached = schedule_id in schedule_headings
        schedule = ComparisonField(
            value=f"Schedule {schedule_id} referenced",
            citation=citation,
            note=None if attached else "No matching schedule heading was found in the supplied PDF.",
        )
    elif schedules:
        schedule = ComparisonField(note="Several schedules are referenced. Check them individually.")
    else:
        schedule = ComparisonField(note="No schedule reference in the supported wording was found.")

    facts = facts if facts is not None else extract_facts(pdf)
    if unreadable:
        for field in (duration, start, schedule, *facts):
            field.note = field.note or "Some PDF pages contain no extractable text."

    return ComparisonFields(duration=duration, start=start, schedule=schedule, facts=facts)
