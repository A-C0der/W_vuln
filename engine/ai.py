from openai import OpenAI
from google import genai


class AIProviderError(Exception):
    pass


class OpenAIProvider:

    @staticmethod
    def get_models(api_key):
        try:
            client = OpenAI(
                api_key=api_key
            )

            response = client.models.list()

            models = []

            for item in response.data:

                model_id = getattr(
                    item,
                    "id",
                    None
                )

                if not model_id:
                    continue

                models.append({
                    "id": model_id,
                    "name": model_id,
                })

            return models

        except Exception as exc:
            raise AIProviderError(
                str(exc)
            )


class GeminiProvider:

    @staticmethod
    def get_models(api_key):
        try:
            client = genai.Client(
                api_key=api_key
            )

            models = []

            for item in client.models.list():

                model_name = getattr(
                    item,
                    "name",
                    None
                )

                if not model_name:
                    continue

                if model_name.startswith("models/"):
                    model_id = model_name.replace(
                        "models/",
                        "",
                        1
                    )
                else:
                    model_id = model_name

                models.append({
                    "id": model_id,
                    "name": model_id,
                })

            return models

        except Exception as exc:
            raise AIProviderError(
                str(exc)
            )


def get_provider_models(
    provider,
    api_key
):

    providers = {
        "openai": OpenAIProvider,
        "gemini": GeminiProvider,
    }

    provider_class = providers.get(
        provider
    )

    if not provider_class:
        raise AIProviderError(
            "Unsupported AI provider."
        )

    return provider_class.get_models(
        api_key
    )