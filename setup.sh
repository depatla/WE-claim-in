#!/bin/bash

echo "================================="
echo " Starting Full VPS Setup"
echo "================================="

# Update server
echo "Updating system..."
sudo apt update -y && sudo apt upgrade -y

# Install PostgreSQL
echo "Installing PostgreSQL..."
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database and user
echo "Creating Database and User..."
sudo -u postgres psql <<EOF
CREATE DATABASE weclaim;
CREATE USER tejpnth WITH ENCRYPTED PASSWORD 'Venky@c5';
GRANT ALL PRIVILEGES ON DATABASE weclaim TO tejpnth;
GRANT ALL ON SCHEMA public TO tejpnth;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO tejpnth;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO tejpnth;
EOF

# Configure PostgreSQL for remote access
echo "Configuring PostgreSQL..."
sudo sed -i "s/#listen_addresses = 'localhost'/listen_addresses = '*'/" /etc/postgresql/*/main/postgresql.conf
echo "host all all 0.0.0.0/0 md5" | sudo tee -a /etc/postgresql/*/main/pg_hba.conf
sudo systemctl restart postgresql

# Open firewall ports
echo "Opening firewall ports..."
sudo ufw allow 5432
sudo ufw allow 3000
sudo ufw allow 80
sudo ufw --force enable

# Install Node.js 20
echo "Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install nodejs -y

# Enable Yarn
echo "Installing Yarn..."
corepack enable
corepack prepare yarn@stable --activate

# Install PM2
echo "Installing PM2..."
sudo npm install -g pm2

# Install Nginx
echo "Installing Nginx..."
sudo apt install nginx -y

# Configure Nginx Reverse Proxy
echo "Configuring Nginx..."
sudo bash -c 'cat > /etc/nginx/sites-available/default <<EOL
server {
    listen 80;
    server_name 160.153.183.110;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
    }
}
EOL'

sudo systemctl restart nginx

echo "================================="
echo " VPS Setup Complete ✅"
echo "================================="
echo ""
echo "Next Steps:"
echo "1. git clone your repo"
echo "2. cd project-folder"
echo "3. Create .env file"
echo "4. yarn install"
echo "5. yarn build"
echo "6. pm2 start yarn --name we-claim -- start"
echo "7. pm2 startup && pm2 save"
echo ""
echo "App will run at:"
echo "http://160.153.183.110"
