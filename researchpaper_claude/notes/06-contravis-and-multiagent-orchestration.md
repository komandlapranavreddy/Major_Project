# Two more contradiction/contract-review papers, both worth knowing about

## ContraVis
**Author/year:** Unspecified authors (cs.HC), ~September 2026.
**Idea:** Models a legal contract as a typed paragraph graph (explicit cross-references +
semantic relationships) that both conditions an LLM's reasoning AND drives an interactive
visualization for a human lawyer reviewing flagged contradictions. Found that
graph-conditioned LLM reasoning catches more injected contradictions than standalone LLM
analysis as contracts get longer.
- arXiv: https://arxiv.org/abs/2609.27014

**What you need from it:** Not a competitor — it's a human-in-the-loop visualization/HCI
tool, not a detection method (no classifier+LLM routing, no calibration, no benchmark-
style evaluation). Cite it only if you build the cross-reference retrieval agent feature
later (its typed-paragraph-graph idea is directly relevant to that).

## Multi-Agent Orchestration of Local LLMs for Contract Review under Resource Constraints
**Author/year:** Yang An, Zhicheng Wu, Z. Yang, Shaolei Zhou, Ya-Qin Yin, Xueyong Wang,
Pinle Qin (2025). Proceedings of the 2025 5th International Conference on Big Data,
Artificial Intelligence and Risk Management (ICBAR 2025), Dongguan, China.
- DOI: https://doi.org/10.1145/3800227.3800266

**Updated 22 November 2026.** The publisher now exposes the methods and evaluation. An et al. decompose manufacturing-contract review into risk dimensions, retrieve from an enterprise knowledge base and fuse specialist agents' outputs. They compare against single-agent controls on 300 synthetic contracts. Their workstation used four RTX 3090 GPUs. This is direct prior art for on-premise agentic contract review under resource constraints. EdgeLegal evaluates a three-way verdict on public NDAs and can test the evidence retained in the selected citation with cached outputs. [Publisher article, §§3–4](https://doi.org/10.1145/3800227.3800266)
