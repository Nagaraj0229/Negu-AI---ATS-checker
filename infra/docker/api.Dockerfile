FROM node:22-alpine

RUN corepack enable
WORKDIR /workspace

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

