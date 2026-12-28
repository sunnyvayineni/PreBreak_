"""Minimal clients for the AI providers a user can bring a key for."""
import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Optional, Tuple

DEFAULT_MODELS = {"gemini": "gemini-3.8-flash", "openai": "gpt-6.2-sol", "anthropic": "claude-sonnet-5-6"}


class ProviderError(Exception):
    pass


def _post(provider: str, url: str, headers: dict, body: dict) -> dict:
    request = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", **headers})
    try:
        with urllib.request.urlopen(request, timeout=90) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        try:
            message = json.load(e)["error"]["message"]
        except Exception:
            message = "no details given"
        raise ProviderError(f"{provider} refused the request ({e.code}): {message[:200]}")
    except (OSError, ValueError) as e:
        raise ProviderError(f"Could not reach {provider}: {type(e).__name__}.")


def complete(provider: str, api_key: str, model: Optional[str], prompt: str) -> Tuple[str, str]:
    """Returns (text, model used)."""
    if provider not in DEFAULT_MODELS:
        raise ProviderError(f"Unknown AI provider '{provider}'.")
    if not api_key.isascii() or any(c.isspace() for c in api_key):
        raise ProviderError("The API key contains invalid characters.")
    model = model or DEFAULT_MODELS[provider]
    try:
        if provider == "gemini":
            data = _post("Gemini", f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model, safe='')}:generateContent",
                         {"x-goog-api-key": api_key}, {"contents": [{"role": "user", "parts": [{"text": prompt}]}]})
            text = "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
        elif provider == "openai":
            data = _post("OpenAI", "https://api.openai.com/v1/chat/completions", {"Authorization": f"Bearer {api_key}"},
                         {"model": model, "messages": [{"role": "user", "content": prompt}]})
            text = data["choices"][0]["message"]["content"]
        else:
            data = _post("Anthropic", "https://api.anthropic.com/v1/messages", {"x-api-key": api_key, "anthropic-version": "2023-06-01"},
                         {"model": model, "max_tokens": 4000, "messages": [{"role": "user", "content": prompt}]})
            text = "".join(b.get("text", "") for b in data["content"])
    except (KeyError, IndexError, TypeError):
        raise ProviderError(f"{provider} returned an answer without text.")
    if not text:
        raise ProviderError(f"{provider} returned an empty answer.")
    return text, model
