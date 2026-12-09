"""One error type for the whole API. Always rendered as {"error": {"code", "message"}},
which is the format the Streamlit frontend already understands."""


class AppError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
