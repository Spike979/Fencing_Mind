---
title: Matcha-TTS-PL v2
emoji: 🗣️
colorFrom: red
colorTo: gray
sdk: static
app_file: index.html
pinned: false
license: mit
short_description: Conversational Polish TTS in your browser
---

# Matcha-TTS-PL v2 · browser playground

Runs [`machinekind/Matcha-TTS-PL-v2`](https://huggingface.co/machinekind/Matcha-TTS-PL-v2) (Studio: the chosen voice's ONNX graph, acoustic model + its
own HiFi-GAN) and [`machinekind/Matcha-TTS-PL-Edge-v2`](https://huggingface.co/machinekind/Matcha-TTS-PL-Edge-v2) (Edge: encoder, decoder and a small
vocoder, optionally streamed in 0.5 s chunks) entirely in the browser via ONNX Runtime Web (WebGPU, WebAssembly fallback);
phonemization via an espeak-ng WebAssembly build (Polish, and English for detected English words), the effects chain in
JavaScript. Nothing is sent to a server; each voice's model is downloaded when you pick it and cached by the browser.

Two synthetic voices (`male_voxcpm_2`, `female_voxcpm_2`, designed with VoxCPM2 — not real people), trained on the
conversational [polish-synthetic-speech-voxcpm2-v2](https://huggingface.co/datasets/machinekind/polish-synthetic-speech-voxcpm2-v2)
dataset. Durations are stochastic by default (a flow-matching duration predictor, one random draw per phoneme); the
deterministic duration predictor is one switch away under "advanced". Model weights CC BY-SA 4.0 (see the model cards and
`ATTRIBUTION.md` there); playground code MIT; espeak-ng GPL-3.0.
