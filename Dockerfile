FROM node:24-slim
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY tsconfig.json ./
COPY src src
RUN yarn build
# Without this the error handler sends stack traces to clients
ENV NODE_ENV=production
# node as PID 1, not yarn, so SIGTERM reaches the graceful shutdown in src/index.ts
CMD ["node", "dist"]
