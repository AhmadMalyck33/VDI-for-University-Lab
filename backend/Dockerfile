# Use Node.js as the base engine
FROM node:18-alpine

# Create a working folder inside the container
WORKDIR /app

# Copy package files and install libraries
COPY package*.json ./
RUN npm install

# Copy the rest of your backend code
COPY . .

# Open the port
EXPOSE 5000

# Command to run the server
CMD ["node", "index.js"]