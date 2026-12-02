# INTAKE.md: content questions for Sean

Answer under each question. Short notes are fine, and so is "don't know" or "skip". I'll turn your answers into the site's text. Anything marked **(needed for launch)** blocks the matching page.

---

## A. Positioning

1. **(needed for launch)** Describe yourself in one sentence, as you'd like a research lead to remember you. Rough is fine, e.g. "Maths undergrad who builds and evaluates multimodal detectors."
2. Which research areas pull you in most right now? Name 1–3, as specifically as you can: e.g. robustness and AI-generated media detection, retrieval and LLM evaluation, probabilistic ML, RL, interpretability.
3. What are you actually applying for, and when? For example: summer 2027 internships, a UROP or research assistantship with an NUS professor, a research-engineering internship at a lab.
4. Are there specific labs, groups, or companies you're aiming at? This changes what goes first on the page.
5. **(needed for launch)** The home card has a **"Limitations"** row. It's meant to be honest and a little self-aware, and that's what makes the concept land. What would you put there? E.g. "First-year; strongest in Python and probability, still building systems depth in C." Or should I draft three options?

## B. Projects: one model card each

For **each** of Deepfake Image Detector, RAG Chatbot, and ETL Pipeline:

| Question                                                               | Deepfake                       | RAG                                                  | ETL                              |
| ---------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------------- | -------------------------------- |
| Solo or team? If team, what was your part?                             |                                |                                                      |                                  |
| When (month/year)? Class project, competition, or self-directed?       |                                |                                                      |                                  |
| What problem, and why did you pick it?                                 |                                |                                                      |                                  |
| Data: size, splits, how you prevented train/test leakage               |                                |                                                      |                                  |
| **(needed for launch)** Headline results with **numbers**              | 0.86 AUROC, and on what split? | precision/recall, faithfulness, groundedness values? | rows/day, runtime, failure rate? |
| What baseline did you compare against? (e.g. ViT alone vs your fusion) |                                |                                                      |                                  |
| Ablations: what did removing each branch or stage do?                  |                                |                                                      |                                  |
| **Failure cases**: where does it break?                                |                                |                                                      |                                  |
| Compute: GPU type and training time                                    |                                |                                                      |                                  |
| What would you try next?                                               |                                |                                                      |                                  |
| Do you have a figure (architecture diagram, ROC curve, eval report)?   |                                |                                                      |                                  |
| Could it be demoed live? (e.g. Streamlit Community Cloud, free)        |                                |                                                      |                                  |

Extra questions:

- **Deepfake:** Is the 0.86 on held-out generators (ones not seen in training) or on a mixed test set? Held-out is a much stronger research claim. Do you have per-generator results?
- **RAG:** Was the golden query set made by you? How many queries?
- **ETL:** This is a data-engineering project, so for a research pitch I'd list it third with a shorter card. Agree?
- **HDB Resale Price Data Analysis** (on GitHub, not on your resume): include it or not? What did you find?

## C. Competitions

For **Launchpad Challenge** and **OpenAI Build Week (Noima)**:

1. Dates, team size, your role.
2. Outcome: placed, finalist, or participated? (Say so either way. "Participated" is fine.)
3. Should the Multi-Agent-Audit-Trail and noima repos be linked?
4. For Noima: what is the DTW motion score, and did you check that it agrees with human judgment?

## D. About page

1. Anything beyond the resume worth one line? For example, why maths, how you got into ML, or what the ASEAN scholarship means to you.
2. Your four languages (English, Chinese, Malay, Cantonese): keep them on About? (I'd say yes, since multilingual NLP is a real research angle.)
3. Anything outside ML you'd want a reader to know? Optional, one line.

## E. Skills

The resume lists Java (Basic) and C (Basic). For a research page I'd drop "Basic" items and group the rest as: Languages / ML / LLM systems / Data. Agree?

## F. Resume

1. Offer a PDF download? If yes, it should be a version **without** your phone and email, to match your contact decision. I can add a LinkedIn-only header variant to your LaTeX resume.
2. The resume repo is public on GitHub. Does it contain your phone and email? If so, consider making it private.

## G. Blog: launch posts

**(needed for launch)** The blog should launch with at least 2 posts. Which could you write first? Pick or propose:

- A paper explainer: which paper? (e.g. one you used in the deepfake project, such as the ViT or CLIP papers)
- "Evaluating a RAG system: what the numbers hid": a write-up of your eval harness
- "What 0.86 AUROC does and doesn't mean for deepfake detection"
- An interview experience post (any interviews so far?)

How often can you realistically post? (Monthly is fine. An honest cadence beats an abandoned blog.)

## H. Housekeeping before launch (not questions, just a checklist)

- [ ] Change your GitHub bio ("idk how to code pls help me :("). Research recruiters will click through from the site.
- [ ] Add READMEs to ETL-Pipeline, ML-Research-Papers-, Implementations-of-ML-algorithms-From-Scratch, and HDB-Resale-Price-Data-Analysis, or make them private if they're not ready.
- [ ] Pin your 4–6 best repos on your GitHub profile.
- [ ] Put the site URL in your LinkedIn and GitHub profiles once it's live.
