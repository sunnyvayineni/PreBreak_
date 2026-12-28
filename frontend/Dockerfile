# Next.js Production Dockerfile
FROM node:22-alpine AS builder

WORKDIR /app
RUN mkdir -p public
COPY package*.json ./
RUN npm ci

COPY . .
# next.config.js bakes the proxy targets in at build time
ARG BACKEND_API_URL=http://backend:8080/api
ARG ANALYSIS_SERVICE_URL=http://analysis-service:8000
ENV BACKEND_API_URL=$BACKEND_API_URL ANALYSIS_SERVICE_URL=$ANALYSIS_SERVICE_URL
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["npm", "run", "start"]
