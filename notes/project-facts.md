# Where the project-card facts come from (checked 2026-12-03, re-checked 2026-12-04)

Every number on the Deepfake and RAG cards traces to a file in Sean's repos. Re-check here before editing a card. The cards were first drafted from the resume and had wrong numbers (10,000 images, a "hand-built" query set), so don't use the resume as a source.

## Deepfake (`buggaticat/Deepfake-Image-Detection-`, HEAD bbcfc5c)

| Card claim | Source | How |
| --- | --- | --- |
| 49,999 / 10,000 / 10,000 images; 25,002 / 5,009 / 5,000 real | `metadata_{train,validation,test}.csv` | Count rows and `label` with a real CSV parser (prompts contain newlines, so `wc -l` overcounts). The configs say 50,000 for train; the CSV has 49,999. |
| Test generators unseen; reals from ImageNet + DOCCI vs LAION + Pexels | same CSVs | Set of `model` per split and label. Test fakes: 20 generators, 0 shared with train (52) or validation (59). |
| 100% of test reals and 3,241 / 5,000 test fakes lack a prompt; 45.5% / 15.5% in train; 38.1% / 40.9% in validation | same CSVs | `prompt` empty. In train, every Pexels real lacks one and every LAION real has one. `preprocess.py` would BLIP-fill these in place, but the committed CSVs are blank, so it is not recorded whether the released model saw BLIP captions or empty strings. Either way the text type tracks the source. |
| z-image-turbo is 1,425 of 5,000 test fakes | `metadata_test.csv` | Count of `model` among fakes. |
| AUROC 0.8624, accuracy 0.7718, F1 0.7194, precision 0.9336, recall 0.5852 | `outputs/results/test_metrics.txt` | As printed. Cross-checked against the confusion matrix. |
| TN 4,792, FP 208, FN 2,074, TP 2,926 | `outputs/results/confusion_matrix.png` | Read off the figure; (4792+2926)/10000 = 0.7718 and 2926/3134 = 0.9336 match the metrics file. |
| Four branches incl. CLIP text; 3,328 fused features; MLP hidden 128 | `src/pipelines/model.py` (`LegacyDeepfakeDetector`) and the released checkpoint | `evaluate.py` builds the model from the checkpoint, not from the config. The checkpoint `config/prod.yaml` downloads (Hugging Face `buggaticat/deepfake_image_detection`, `best_model.pt`, commit 51696bc) has `clip_model.*` keys and `fusion_head.1.weight` of shape [128, 3328] = 768 ViT + 1792 EfficientNet-B4 + 256 FFT + 512 CLIP. Read without unpickling: range-fetch the first 1 MB and walk `data.pkl` with `pickletools.genops`. Assumption: this is the checkpoint that produced `test_metrics.txt` (same-day upload, and `evaluate.py` can only load this legacy architecture). |
| `use_clip: false` in the config | `config/*.yaml` | Written by the Optuna search from its best trial (#15), then hand-edited. It does not describe the released checkpoint. |
| Val AUROC per branch set, 46 trials, 43 scored (the card's Ablation table) | `outputs/hyperparam/database/optuna_search.db` | Max of `trial_intermediate_values` per combination of `use_*` params, decoded as below. Without / with CLIP text: V+E+F 0.795 (25) / 0.735 (1, pruned after 1 epoch); V+E 0.769 (2) / none; E+F 0.764 (4) / 0.731 (1, pruned); E 0.757 (1) / 0.758 (1); V+F 0.630 (1) / 0.620 (2); V none / 0.617 (4); F none / 0.509 (1). No trial used CLIP text alone. |
| Validation split is all 10,000 images in the search | TensorBoard log of trial 15 | The `Val/pred_probs` histogram has `num` = 10,000 at both epochs, and there are 6,250 = 2 × 3,125 training steps (49,999 / 16). |
| App feeds the text branch an empty string | `src/pipelines/inference.py` | `tokenizer("")` in `predict_probability`. |
| May–Sep 2026 | commit history | First commit 2026-05-19, last 2026-09-06. |

**Optuna gotcha.** `trial_params.param_value` stores a categorical as the *index* into its choices. The branch flags use `[true, false]`, so 0 means on. Decode through `distribution_json`; reading 0 as off inverts every branch. A reviewer did that and reported "CLIP text only: 0.795", which is really ViT + EfficientNet + FFT. Trial #15's dropout and learning rate match `config/local.yaml` exactly, which confirms the decoding.

Decode with `sqlite3`: for each `trial_params` row, `json.loads(distribution_json)`; if its `name` is `CategoricalDistribution`, the value is `attributes.choices[int(param_value)]`.

**What the evidence supports.** Not a demonstrated caption shortcut. On validation, adding CLIP text never clearly helped, and the prompt-missing rate is nearly equal across labels there, so validation can't reveal a shortcut. On test, every image with an original prompt is fake and the released checkpoint reads the text, so the test score's dependence on text is an open, unmeasured question. The card says exactly this.

`optuna_search_1.db` is an older study (May 2026): no branch flags, 10,000-image train and 1,000-image validation subsets. Don't put its numbers next to the newer ones.

## RAG (`buggaticat/RAG-Chatbot`)

| Card claim | Source | How |
| --- | --- | --- |
| Vectara Open RAGBench, arXiv subset | `load_data.py` (`REPO_ID = "vectara/open_ragbench"`, `pdf/arxiv/*`) | |
| 3,045 queries: 1,793 abstractive, 1,252 extractive; 396 papers; 1,131 use a table or figure, 983 a figure | `eval/golden_dataset/{queries,qrels,answers}.json` | `len()` of each (same ids in all three); `type` and `source` fields of queries; distinct `doc_id` in qrels. |
| Chunks of up to 280 tokens; tables as own chunks; figures via BLIP captions | `rag/ingestion/config.py`, `build_documents.py`, `embed.py` | |
| Up to 3 sub-questions, top 5 chunks, up to 2 retries | `cli/main.py` (`max_subquestions=3`, `max_context_retries=2`), `rag/retrieval/config.py` (`DEFAULT_TOP_K = 5`) | |
| Dense-only retrieval; reranker off by default; BM25 not wired in | `rag/retrieval/hybrid_search.py`, `chatbot/workflow.py` | `QdrantVectorStore` is built without `enable_hybrid`; `FASTEMBED_SPARSE_MODEL` is never used; `rerank_top_n` defaults to `None` and the CLI doesn't set it. |
| Ragas context precision, context recall, faithfulness, response groundedness | `eval/retrieval_and_answer_quality/retrieval_and_answer_quality.py` | |
| CI runs the tests affected by each push | `.github/workflows/targeted-tests.yml` | |
| No measured results | whole repo | No eval report is checked in. |
| Aug 2026 | commit history | 2026-08-08 to 2026-08-22. |
