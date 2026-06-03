"""
Geração de áudio (Fase 3).

TODA a chamada de TTS fica isolada atrás de tts_generate(roteiro) -> bytes.
Motivo: se a qualidade da voz não agradar, trocamos o motor sem mexer no resto.

Motor: Google Gemini 3.1 Flash TTS (multi-speaker nativo).
Schema confirmado na doc oficial (ai.google.dev/gemini-api/docs/speech-generation):
  - model: gemini-3.1-flash-tts-preview
  - generate_content com response_modalities=["AUDIO"] e multi_speaker_voice_config
  - máximo de 2 locutores; o nome do speaker casa com o rótulo no texto
  - retorno: PCM cru 24kHz, 16-bit, mono -> embrulhamos em WAV aqui
"""

from __future__ import annotations

import io
import os
import wave

from google import genai
from google.genai import types

# Model id confirmado na documentação atual do Google (preview).
_MODEL = "gemini-3.1-flash-tts-preview"

# Vozes prebuilt (das 30 disponíveis). Duas vozes distintas para A e B.
_VOICE_A = "Puck"   # mais animada
_VOICE_B = "Kore"   # mais firme/calma

# Rótulos usados no roteiro (devem casar com o que o Claude Haiku gera).
_SPEAKER_A = "Locutor A"
_SPEAKER_B = "Locutor B"

# Formato do áudio retornado pelo Gemini TTS.
_RATE = 24000
_CHANNELS = 1
_SAMPLE_WIDTH = 2  # 16-bit

_INSTRUCAO = (
    "Narre a seguinte conversa de podcast em português do Brasil, de forma "
    "natural e descontraída, respeitando as marcações entre colchetes:\n\n"
)


class TTSError(Exception):
    """Erro tratável na geração de áudio."""


def _pcm_para_wav(pcm: bytes) -> bytes:
    """Embrulha o PCM cru do Gemini num container WAV tocável."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(_CHANNELS)
        wf.setsampwidth(_SAMPLE_WIDTH)
        wf.setframerate(_RATE)
        wf.writeframes(pcm)
    return buf.getvalue()


def tts_generate(roteiro: str) -> bytes:
    """Recebe o roteiro (marcado por Locutor A/B) e devolve os bytes do áudio (WAV).

    Única porta de entrada para o TTS — não chamar o SDK do Gemini em outro lugar.
    """
    if not roteiro or not roteiro.strip():
        raise TTSError("Roteiro vazio — nada para sintetizar.")

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise TTSError("GEMINI_API_KEY não configurada. Preencha o backend/.env.")

    client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(
        response_modalities=["AUDIO"],
        speech_config=types.SpeechConfig(
            multi_speaker_voice_config=types.MultiSpeakerVoiceConfig(
                speaker_voice_configs=[
                    types.SpeakerVoiceConfig(
                        speaker=_SPEAKER_A,
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                voice_name=_VOICE_A
                            )
                        ),
                    ),
                    types.SpeakerVoiceConfig(
                        speaker=_SPEAKER_B,
                        voice_config=types.VoiceConfig(
                            prebuilt_voice_config=types.PrebuiltVoiceConfig(
                                voice_name=_VOICE_B
                            )
                        ),
                    ),
                ]
            )
        ),
    )

    try:
        resp = client.models.generate_content(
            model=_MODEL,
            contents=_INSTRUCAO + roteiro,
            config=config,
        )
    except genai.errors.APIError as exc:
        raise TTSError(
            f"Falha no Gemini TTS (código {getattr(exc, 'code', '?')}): "
            f"{getattr(exc, 'message', str(exc))}"
        ) from exc
    except Exception as exc:  # rede, SDK, etc.
        raise TTSError(
            f"Erro inesperado ao gerar áudio: {exc.__class__.__name__}."
        ) from exc

    # Extrai os bytes PCM do retorno (inline_data.data).
    try:
        pcm = resp.candidates[0].content.parts[0].inline_data.data
    except (AttributeError, IndexError, TypeError) as exc:
        raise TTSError(
            "O Gemini não retornou áudio (resposta sem inline_data)."
        ) from exc

    if not pcm:
        raise TTSError("O Gemini retornou áudio vazio.")

    return _pcm_para_wav(pcm)
