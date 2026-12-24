FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214

RUN if [ "$(npm --version)" != "11.21.3" ]; then npm install --global npm@11.21.3; fi \
	&& test "$(npm --version)" = "11.21.3"

WORKDIR /workspace

# Give new dependency volumes the same owner as the development process.
RUN mkdir -p /home/node/.npm node_modules tools/lint/node_modules \
		packages/core/node_modules packages/dom/node_modules \
		packages/vanilla/node_modules packages/react/node_modules packages/angularjs/node_modules \
		examples/vanilla/node_modules examples/react/node_modules examples/angularjs/node_modules \
	&& chown -R node:node /home/node/.npm /workspace

USER node
CMD ["sh", "-c", "npm ci && exec npm run dev -- --host 0.0.0.0 --port 5173 --strictPort"]
