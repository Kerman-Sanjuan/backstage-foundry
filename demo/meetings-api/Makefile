.PHONY: install run test example

install:
	python3 -m venv .venv
	.venv/bin/pip install --upgrade pip
	.venv/bin/pip install -r requirements.txt

run:
	.venv/bin/uvicorn app:app --reload --port 8080

test:
	.venv/bin/python -m unittest discover -s tests -v

example:
	./examples.sh
