IMAGE_NAME=pexa
IMAGE_TAG=latest

.PHONY: test install format lint clean venv help db-init build run stop logs status restart

# Run tests
test:
	PYTHONPATH=. uv run pytest $(TEST) -v

# Install dependencies and create .venv
install:
	uv sync --locked

# Format code with Black
format:
	uv run black app/ tests/

# Check code formatting
lint:
	uv run black --check app/ tests/

# Create/sync the uv virtual environment
venv:
	uv sync

# Clean up cache files
clean:
	find . -type f -name "*.pyc" -delete
	find . -type d -name "__pycache__" -delete
	find . -type d -name "*.egg-info" -exec rm -rf {} +

# Build Docker image
build:
	docker compose build pexa

# Start deployment using existing images
run:
	docker compose up -d

# Build and deploy containers
deploy:
	docker compose up -d --build

# Stop docker compose deployment
stop:
	docker compose down

# Tail logs from all services
logs:
	docker compose logs -f

# Show status of running containers
status:
	docker compose ps

# Restart all containers
restart:
	docker compose restart

# Setup db for manual testing
db-init:
	./bin/init_db.sh

# Show help
help:
	@echo "Available commands:"
	@echo "  test        - Run tests"
	@echo "  install     - Install dependencies and create .venv with uv"
	@echo "  format      - Format code with Black"
	@echo "  lint        - Check code formatting"
	@echo "  venv        - Create/sync the uv virtual environment"
	@echo "  clean       - Clean up cache files"
	@echo "  help        - Show this help message"
	@echo "  db-init     - Setup user for manual testing (NOTE: needs api running)"
	@echo "  build       - Build Docker Images"
	@echo "  run         - Start deployment without rebuilding"
	@echo "  deploy      - Build and deploy"
	@echo "  stop        - Stop docker compose deployment"
	@echo "  logs        - Tail logs from all services"
	@echo "  status      - Show status of running containers"
	@echo "  restart     - Restart all containers"
