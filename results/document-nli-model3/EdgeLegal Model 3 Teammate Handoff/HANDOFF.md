# EdgeLegal Model 3 handoff

## Files to keep together

This folder contains the trained checkpoint, training sources, run logs, manifests and saved predictions. Start with the full results report. The checkpoint is 1.74 GB. Share the folder through OneDrive and keep its layout so the links and evaluation command work.

[Trained checkpoint](results/document-nli-model3/final/model3-seed2026-stride192/document_v2_seed2026_stride192.pt)

[Full Model 3 results report](results/document-nli-model3/MODEL3_RESULTS.md)

## Verified results

The selected checkpoint is epoch 3 of DeBERTa-v3-large, seed 2026, with 192-token overlap. Development accuracy was 928/1,037 (89.49%). On the same 1,751 test cases, the original model scored 1,560 and Model 3 scored 1,590 (90.81%). Model 3 caught 145/189 contradictions and produced 74 false mentions. On all 2,091 official test cases, it scored 1,883 (90.05%). The official full-split result and the matched-cohort comparison have different denominators.

The final run summary, manifest and paired comparison are under results/document-nli-model3/final/model3-seed2026-stride192/. The manifest locks epoch 3 using development results and records the hashes of the prediction files and checkpoint.

## Reproduce the comparison from saved outputs

From this folder, use Python with scikit-learn installed.

```powershell
python -m kaggle_training.model3.compare_predictions results/document-nli-model3/final/model3-seed2026-stride192
```

This uses the included public ContractNLI development and test annotations and both models' saved predictions. It runs without a GPU, provider credentials or a checkpoint.

## Pick up the app work

The current app loader expects the original document model. Model 3 adds a different classifier head and evidence features, so loading this file into the existing model class will fail. For integration, use the DocumentNLIV2 class in kaggle_training/model3/train_document_v2.py and the GPU inference path in kaggle_training/model3/run_model3.py (predict_test) as the reference. The manifest specifies the exact backbone revision, tokenization settings and enabled components. Retain the original loader as a control, check that Model 3 reproduces saved predictions, then verify its citations and runtime in the app. The existing citation audit used the original model's windows.

The original paste-ready notebook cell is included because the notebook builder reads its embedded baseline. The readable trainer and runner in kaggle_training/model3/ are the versions that produced the final run.
