from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()

FAKE_TOKENS = {"secret-token-asha": "asha", "secret-token-ravi": "ravi"}


def get_current_user(authorization: Annotated[str | None, Header()] = None) -> str:
    # Expect a header like:  Authorization: Bearer secret-token-asha
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")
    token = authorization.removeprefix("Bearer ")
    user = FAKE_TOKENS.get(token)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user


CurrentUser = Annotated[str, Depends(get_current_user)]


@app.get("/me")
def read_me(user: CurrentUser):
    return {"username": user}


@app.get("/public")
def public():
    return {"message": "Anyone can see this"}
