FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-venv tesseract-ocr tesseract-ocr-eng ca-certificates && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/negu-venv
ENV PATH="/opt/negu-venv/bin:$PATH" RESUME_PYTHON=/opt/negu-venv/bin/python
WORKDIR /workspace
COPY apps/api/processing/requirements.txt /tmp/negu-requirements.txt
RUN python -m pip install --no-cache-dir --only-binary=:all: -r /tmp/negu-requirements.txt
RUN corepack enable
COPY package.json pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY apps/api apps/api
COPY packages/contracts packages/contracts
RUN pnpm --filter @negu/contracts build
RUN pnpm --filter @negu/api db:generate
EXPOSE 4000
CMD ["pnpm", "--filter", "@negu/api", "dev"]