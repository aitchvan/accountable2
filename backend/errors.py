"""Errors the app expects, and the JSON answers they turn into."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class NotFound(Exception):
    def __init__(self, record: str):
        super().__init__(f"This {record} doesn't exist. It may have been deleted.")


class NotSignedIn(Exception):
    """The request has no valid session. The app shows the sign-in screen (U1, U7)."""

    def __init__(self):
        super().__init__("Sign in to continue.")


class SignInUnavailable(Exception):
    """Supabase couldn't be reached to check the session, so nothing can be done yet."""

    def __init__(self):
        super().__init__(
            "Accountable can't check your sign-in right now. Check your internet connection, then try again."
        )


class Invalid(Exception):
    """Input that breaks a rule, with a message for the field it's about."""

    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.errors = {field: message}


# Plain words for the checks Pydantic does by itself.
_MESSAGES = {
    "missing": "This is needed.",
    "literal_error": "Choose one of the options.",
    "extra_forbidden": "This can't be set.",
}


def _message(error: dict) -> str:
    kind = error["type"]
    if kind == "value_error":
        return str(error["ctx"]["error"])
    if kind in _MESSAGES:
        return _MESSAGES[kind]
    if kind == "string_too_long":
        return f"Use {error['ctx']['max_length']} characters or fewer."
    if kind.startswith("date"):
        return "Enter a valid date."
    if kind.startswith(("int", "greater", "less", "finite")):
        return "Enter a valid number."
    return "Check this value."


def _invalid(errors: dict[str, str]) -> JSONResponse:
    return JSONResponse({"message": next(iter(errors.values())), "errors": errors}, status_code=422)


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(NotFound)
    def not_found(_request: Request, error: NotFound):
        return JSONResponse({"message": str(error)}, status_code=404)

    @app.exception_handler(NotSignedIn)
    def not_signed_in(_request: Request, error: NotSignedIn):
        return JSONResponse({"message": str(error)}, status_code=401)

    @app.exception_handler(SignInUnavailable)
    def sign_in_unavailable(_request: Request, error: SignInUnavailable):
        return JSONResponse({"message": str(error)}, status_code=503)

    @app.exception_handler(Invalid)
    def invalid(_request: Request, error: Invalid):
        return _invalid(error.errors)

    @app.exception_handler(RequestValidationError)
    def invalid_request(_request: Request, error: RequestValidationError):
        # An address such as /deals/abc can't belong to any record.
        if any(item["loc"][0] == "path" for item in error.errors()):
            return JSONResponse({"message": "This record doesn't exist."}, status_code=404)
        errors: dict[str, str] = {}
        for item in error.errors():
            field = str(item["loc"][1]) if len(item["loc"]) > 1 else "form"
            errors.setdefault(field, _message(item))
        return _invalid(errors)
