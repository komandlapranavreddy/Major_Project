# EdgeLegal Model 3 results

**Website status, 30 November 2026:** Model 3 has since been connected to the local live review path. A real-checkpoint API smoke test passed; integrated benchmark parity and the complete browser workflow are still unverified. See [current product handoff](../../docs/CURRENT_PRODUCT_HANDOFF.md).

Training completed on 25 November 2026. Report prepared on 26 November 2026.

## Executive summary

Model 3 correctly classified **1,590 of 1,751 ContractNLI test cases (90.81%)** on the same 103 contracts used to evaluate EdgeLegal's original document model. The original got **1,560 of 1,751 (89.09%)**. The gain was **1.71 percentage points** with a **95% paired contract-bootstrap interval of +0.57 to +2.86 points**. Model 3 caught seven more contradictions and made five fewer false mentions. [Matched comparison](final/model3-seed2026-stride192/paired_comparison.json)

Epoch 3 was selected using the development set. It scored **89.49% on development** and **90.05% on the full official test split** of 2,091 cases. The latter score describes a larger set of contracts. The matched 1,751-case comparison measures the change against our original model. The final checkpoint and predictions are available for app integration and citation evaluation. [Run manifest](final/model3-seed2026-stride192/manifest.json)

## What we trained

The input is one non-disclosure agreement (NDA) and one statement about it. The model returns **Entailment** if the contract supports the statement, **Contradiction** if the contract conflicts with it, or **Not Mentioned** if the contract supplies neither relation. ContractNLI supplies verdict labels and annotates supporting text for Entailment and Contradiction. [ContractNLI, Koreeda and Manning (2021)](https://aclanthology.org/2021.findings-emnlp.164/)

Model 3 fine-tuned an existing **DeBERTa-v3-large NLI checkpoint** on ContractNLI. We tested a larger encoder and changes to how it combines evidence because the original model still missed 51 of 189 contradictions on the matched test cohort. The experiment evaluates the combined configuration. [Trainer source](../../kaggle_training/model3/train_document_v2.py)

1. The tokenizer pairs the hypothesis with each overlapping contract window. The **512-token limit includes the hypothesis and special tokens**, and consecutive contract windows overlap by **192 tokens**.
2. The encoder gives each window a representation. An evidence head scores each window. During training, annotations supervise whether a complete span falls in a window. Windows containing only clipped annotations are excluded from that part of the loss.
3. The model pools the window representations using their evidence scores. A learned extra vector gives the pooling step a way to represent weak or absent evidence. The classifier also receives four summary features from the evidence scores and produces a three-way verdict. For development and test predictions, the model receives the contract and hypothesis. The scorer joins the verdict to the benchmark label after prediction. [Evaluation runner](../../kaggle_training/model3/run_model3.py)

| Setting | Model 3 run |
|---|---|
| Starting checkpoint | `MoritzLaurer/DeBERTa-v3-large-mnli-fever-anli-ling-wanli` |
| Pinned checkpoint revision | `b3546ea6b0346eb6f8d5d68b13c7dc6d0376b3d7` |
| Training / development | 7,191 pairs from 423 contracts / 1,037 pairs from 61 contracts |
| Epochs / random seed | 3 / 2026 |
| Optimizer | Fused AdamW, eight pairs accumulated per update, gradient clipping at 1.0 |
| Learning rates | Encoder and pooler 1e-5, new heads 5e-5, linear schedule with 10% warmup |
| Training objective | Three-way classification with 0.05 label smoothing plus evidence loss weighted at 0.5 |
| Runtime | Kaggle Tesla T4, FP16 mixed precision, gradient checkpointing |
| Software used | PyTorch 2.11.0+cu130, Transformers 5.20.2, Tokenizers 0.23.3, scikit-learn 1.6.1 |
| Checkpoint selection | Highest development accuracy, with ties broken by macro F1 and then earlier epoch |

The run used **about 13 hours 7 minutes** of measured training, development scoring and test scoring. Queueing, setup and artifact publication were additional. Checkpoint recovery was verified on Kaggle when a new session resumed epoch 1 at case 641. [Run manifest](final/model3-seed2026-stride192/manifest.json) · [Final Kaggle execution log](final/edgelegal-model3-segment-04.log)

## Development results by epoch

| Model | Accuracy | Macro F1 | Contradictions caught | Entailments caught | Not Mentioned caught | False mentions |
|---|---:|---:|---:|---:|---:|---:|
| Original document model | 893/1,037 (86.11%) | 0.8113 | 71/95 | 473/519 | 349/423 | 74 |
| Model 3, epoch 1 | 889/1,037 (85.73%) | 0.8011 | 73/95 | 470/519 | 346/423 | 77 |
| Model 3, epoch 2 | 916/1,037 (88.33%) | 0.8237 | 69/95 | 489/519 | 358/423 | 65 |
| **Model 3, epoch 3** | **928/1,037 (89.49%)** | **0.8427** | **73/95** | **489/519** | **366/423** | **57** |

Epoch 1 was four verdicts below the original. Epoch 2 improved overall accuracy while catching two fewer contradictions than the original. The selected epoch 3 corrected **45** original errors and introduced **10**, for **35 net additional correct verdicts** and **+3.38 percentage points** on development. The team used these cases to choose the checkpoint, so the test comparison is the more informative estimate of improvement. [Epoch history](final/model3-seed2026-stride192/manifest.json) · [Saved development predictions](final/model3-seed2026-stride192/dev_predictions.json)

## Test results on the same 103 contracts

| Metric | Original | Model 3 | Change |
|---|---:|---:|---:|
| Correct verdicts | 1,560/1,751 (89.09%) | 1,590/1,751 (90.81%) | +30 cases / +1.71 points |
| Macro F1 | 0.8503 | 0.8691 | +0.0188 |
| Contradiction recall | 138/189 (73.02%) | 145/189 (76.72%) | +7 correct |
| Entailment recall | 759/820 (92.56%) | 777/820 (94.76%) | +18 correct |
| Not Mentioned recall | 663/742 (89.35%) | 668/742 (90.03%) | +5 correct |
| False mentions | 79 | 74 | −5 |

Recall is the share of examples of a true class that the model labels correctly. Macro F1 gives equal weight to the three classes. A false mention occurs when a true Not Mentioned case gets an Entailment or Contradiction verdict.

Model 3 fixed **65** of the original model's errors and introduced **35**. Both models got **1,525** cases right and **126** cases wrong. Model 3 still missed **44 of 189 contradictions**. The paired interval accounts for cases from the same contract by resampling whole contracts. Both models made verdict predictions without hosted LLM calls for this comparison. [Paired test results](final/model3-seed2026-stride192/paired_comparison.json)

### Full official test split

On **123 contracts and 2,091 pairs**, Model 3 got **1,883/2,091 correct (90.05%)**, macro F1 **0.8573**, with **168/220** contradictions, **917/968** entailments and **798/903** Not Mentioned cases correct. It made **105 false mentions**. The matched comparison above uses the 103 contracts from the original evaluation protocol. That protocol excluded 20 contracts inspected in an earlier diagnostic. Earlier retrieval diagnostics also used data from the official split. The checkpoint was locked on development before this test run. [Full-split summary](final/model3-seed2026-stride192/summary.md) · [Test predictions](final/model3-seed2026-stride192/test_predictions.json) · [Checkpoint lock](final/model3-seed2026-stride192/locked_dev.json)

## What this supports for the paper and the app

- **Paper.** Report the **+1.71-point gain on identical cases**, the class-level changes and the paired interval. The larger backbone, overlap, pooling features and training settings changed together. The experiment measures their combined effect. An ablation would be needed to isolate the contribution of each change.
- **Citations.** The existing citation audit replayed the original model's evidence windows. Model 3's verdict scores leave evidence support, citation selection and PDF highlights as separate evaluation questions. Its saved predictions include top-window offsets for a follow-up.
- **App.** The original `DocumentReviewer` instantiates `DocumentNLI`. Model 3's weights require the `DocumentNLIV2` architecture and settings from the manifest. The offline GPU runner shows the model-loading procedure. For integration, check prediction parity on the same text, then verify the quoted clause, page highlight and latency on representative PDFs. [Model 3 inference reference](../../kaggle_training/model3/run_model3.py)

## Teammate handoff and verification

Send **`document_v2_seed2026_stride192.pt` (1.74 GB)** separately from **`model3-teammate-handoff.zip`**. The ZIP contains this report, `HANDOFF.md`, source code, saved predictions, manifests, logs and evaluation inputs. Keep the checkpoint filename and put the file beside the run manifest if you want the relative link below to work after extracting the ZIP.

**Checkpoint SHA-256**

```text
6297b88ac52e3ca855af102d0fed0c25c697e356e68799f1d99e973a45baebd0
```

[Trained checkpoint](final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt) · [Private Kaggle run](https://www.kaggle.com/code/saimanideepkatta/edgelegal-model3-segment-04)

To reproduce the matched scores, run the following from the extracted ZIP root or the repository root using Python with scikit-learn installed. The script joins saved verdicts by contract and hypothesis and checks them against the original annotations. Recomputing these metrics requires no GPU, model weights or API key. [Comparison script](../../kaggle_training/model3/compare_predictions.py)

```powershell
python -m kaggle_training.model3.compare_predictions results/document-nli-model3/final/model3-seed2026-stride192
```

