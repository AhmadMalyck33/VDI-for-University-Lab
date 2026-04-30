# Use Node.js to build the website
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Open the port (Vite default is 5173)
EXPOSE 5173

# Command to run the website
CMD ["npm", "run", "dev", "--", "--host"]