FROM node:20-slim

# Install ffmpeg
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install backend dependencies
COPY server/package*.json ./server/
RUN cd server && npm install

# Install frontend dependencies and build
COPY client/package*.json ./client/
RUN cd client && npm install

COPY client/ ./client/
RUN cd client && npm run build

# Copy backend code
COPY server/ ./server/

# Serve frontend from backend
RUN mkdir -p server/outputs server/uploads

EXPOSE 3000

ENV PORT=3000

CMD ["node", "server/server.js"]
