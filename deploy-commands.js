const fs = require("fs");
const path = require("path");
const { REST, Routes } = require("discord.js");
require("dotenv").config();

const commands = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith(".js"));

for (const file of commandFiles) {
    const command = require(`./commands/${file}`);

    if ("data" in command && "execute" in command) {
        commands.push(command.data.toJSON());
        console.log(`O seguinte comando foi carregadO: ${command.data.name}`);
    } else {
        console.log(`⚠ O arquivo ${file} está faltando "data" ou "execute"`);
    }
}

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log("🔄 Atualizando comandos (GLOBAL)...");

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands }
        );

        console.log("✅ Comandos registrados com sucesso!");
    } catch (error) {
        console.error("❌ Erro ao registrar comandos:");
        console.error(error);
    }
})();
