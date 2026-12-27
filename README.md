# Pexa - Personal Expense API

A self hostable API for personal expense tracking built with [FastAPI](https://github.com/fastapi/fastapi)

## Context

There are many great Open Source options for personal finance tracking. However, I felt like they were either too feature full or lacking particular features I was looking for.
Pexa strives to achieve a middle ground where it can track your personal finances and share the progress with your significant other so that multiple people can register expenses on the same account.

:warning: This API is still in early stages of development.

## Goal

Primary:

* Simple expense tracking to allow client front-ends to graph information in a simple way
* Allow multiple users to record expenses in the same account (Great for couples)
* Easy to self host

North star:

* Build an API Standard that can be integrated with custom UI client applications (both desktop and mobile) to achieve a modular ecosystem
* Support delay tolerant operation (register your expenses when you're offline in your client app and then sync when you're connected)

## Technology

I chose FastAPI because python was my first language and since I'm not a back-end engineer, I preferred to ignore the barrier of a new language to make it easier to progress.
I've built a couple tools using Django and worked in a professional setting with Flask, so I wanted to learn a new framework and FastAPI seemed promising.

## Contributing

Contributions are welcome! :smile:

If you wish to contribute:
- Fork the project and create a PR.
- Create an issue on this repo.
- I have a Discord for my projects, I can add you to it.

This is my first Open Source project that I am looking for contributions for and I am still learning how to manage this :blush:

## Setup

1. Copy `.env.example` to `.env` and fill in secrets.
2. Install dependencies:

```sh
make install
```

This uses [uv](https://docs.astral.sh/uv/) to create `.venv` and install the locked dependencies. You can also run `uv sync` directly.

3. Run the Alembic migrations:

```sh
uv run alembic upgrade head
```

4. Run the app locally:

```sh
uv run uvicorn app.main:app --reload
```

You can also activate the environment with `source .venv/bin/activate` and run `alembic`/`uvicorn` directly.

5. Quickly setup a  user for manual testing

```sh
make db-init
```

## Docker Compose

1. Create and configure your environment file:

```sh
cp env.example .env
```
**NOTE**: make sure to have `.env` on the directory you're running the docker command on. This will also create a database file if it doesn't exist.

2. Create database directory:

```sh
mkdir data
sudo chown 1000:1000 data
```

3. Build the Docker image:

```sh
make build
```

4. Start Pexa:

```sh
make run
```

## Deployment

For instructions on deploying Pexa on your own server, see the [deployment guide](docs/deployment.md).

## Running Tests

To run the test suite:

```sh
make test
```

This executes all tests in the `tests/` directory through uv using the locked dependencies. If you prefer, run `uv run pytest` directly (with `PYTHONPATH=.`).

## License

This project is licensed under the terms of the MIT license.
