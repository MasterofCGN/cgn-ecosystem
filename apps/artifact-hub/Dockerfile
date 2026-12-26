FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
COPY package-lock.json ./
COPY packages ./packages
COPY apps ./apps
COPY workers ./workers
COPY tsconfig.json ./
RUN npm install --no-audit --no-fund
RUN npm run build --workspace @cgn/shared-types
RUN npm run build --workspace @cgn/artifact-hub

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app ./
EXPOSE 3001
CMD ["npm","run","start","--workspace","@cgn/artifact-hub"]
