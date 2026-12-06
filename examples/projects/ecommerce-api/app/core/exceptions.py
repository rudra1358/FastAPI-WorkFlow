"""Domain exceptions.

Services raise these instead of HTTPException, so the business logic does not know
it is running inside a web framework (it could be reused by a CLI or a worker).
One exception handler (registered in main.py) turns them into JSON responses.
"""
from fastapi import Request
from fastapi.responses import JSONResponse


class DomainError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    status_code = 409


class OutOfStockError(ConflictError):
    pass


class PermissionDeniedError(DomainError):
    status_code = 403


async def domain_error_handler(request: Request, exc: DomainError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})
