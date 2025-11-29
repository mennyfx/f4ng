require("dotenv").config();
const {
    Client,
    GatewayIntentBits,
    Collection,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");
const fs = require("fs");

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

client.commands = new Collection();

// ==== BANCO DE DADOS ====
let sessions = fs.existsSync("./sessions.json") ? JSON.parse(fs.readFileSync("./sessions.json", "utf-8")) : [];
const saveSessions = () => fs.writeFileSync("./sessions.json", JSON.stringify(sessions, null, 2));

// ==== CARREGA COMANDOS ====
fs.readdirSync("./commands").filter(f => f.endsWith(".js")).forEach(file => {
    const cmd = require(`./commands/${file}`);
    client.commands.set(cmd.data.name, cmd);
});

client.once("ready", () => console.log(`${client.user.tag} online!`));

// ==== INTERAÇÕES ====
client.on("interactionCreate", async i => {

    // 1. COMANDOS SLASH
    if (i.isChatInputCommand()) {
        const cmd = client.commands.get(i.commandName);
        if (cmd) await cmd.execute(i, sessions, saveSessions);
        return;
    }

    // 2. MODAL SUBMIT
    if (i.isModalSubmit() && i.customId === "modal_criar_sessao") {
        const titulo = i.fields.getTextInputValue("nome_sessao");
        const dataStr = i.fields.getTextInputValue("data_sessao");
        const horaStr = i.fields.getTextInputValue("horario_sessao");
        const descricao = i.fields.getTextInputValue("descricao_sessao") || "Sem descrição";

        const [dia, mes, ano] = dataStr.split("/").map(Number);
        const [hora, min] = horaStr.split(":").map(Number);
        const data = new Date(ano, mes - 1, dia, hora, min);

        if (isNaN(data)) return i.reply({ content: "Data/horário inválido!", ephemeral: true });

        const id = Date.now().toString(36);
        const nova = {
            id,
            title: titulo,
            date: data.toISOString(),
            description: descricao,
            master: i.user.id,
            channelId: i.channelId,
            players: [i.user.id],
            no: []
        };

        sessions.push(nova);
        saveSessions();

        const embed = new EmbedBuilder()
            .setTitle("❯❯❯❯  " + titulo + " ⚠︎")
            .setDescription("⌞" + descricao + "⌝")
            .addFields(
                { name: "Data & Hora", value: `<t:${Math.floor(data/1000)}:F>`, inline: false },
                { name: `Presença confirmada: (${nova.players.length})`, value: `<@${i.user.id}>`, inline: false }
            )
            .setColor("#a229ff")
            .setFooter({ text: `Confirme a sua presença com os botões abaixo! — ID: ${id}` })
            .setThumbnail("https://files.catbox.moe/24n0rq.gif")
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`join_${id}`).setEmoji("✅").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId(`no_${id}`).setEmoji("❌").setStyle(ButtonStyle.Secondary)
        );

        await i.reply({ embeds: [embed], components: [row] });
        return;
    }

    // 3. BOTÕES (só emoji)
        if (i.isButton()) {
        const [acao, id] = i.customId.split("_");
        const s = sessions.find(x => x.id === id);
        if (!s) return i.reply({ content: "Essa sessão não existe mais!", ephemeral: true });

        const uid = i.user.id;

        // === PASSO 1: Mensagem "aguarde..." ===
        await i.reply({ 
            content: "<a:x5_loading:1444403952992125038> `Aguarde enquanto confirmamos sua presença`...", 
            ephemeral: true 
        });

        // Remove das listas
        s.players = s.players.filter(x => x !== uid);
        s.no = s.no.filter(x => x !== uid);

        // Adiciona na lista certa
        if (acao === "join") s.players.push(uid);
        if (acao === "no") s.no.push(uid);

        saveSessions();

        // === PASSO 2: Embed final (aparece 1 segundo depois) ===
        setTimeout(async () => {
            const feedback = new EmbedBuilder()
                .setTitle(acao === "join" ? "<:AeroThumbsup:1444403633100820571> Sua presença foi confirmada!" : "<:AeroThumbsdown:1444422547146932265> É uma pena...")
                .setDescription(
                    acao === "join"
                        ? `É um prazer te ter na próxima sessão!`
                        : `Vejo você na próxima sessão! Ou não...`
                )
                .setColor("#a229ff")
                .setFooter({ text: "福" })
                .setTimestamp();

            // Edita a mensagem efêmera anterior
            await i.editReply({ content: "", embeds: [feedback] });
        }, 1000); // 1 segundo de delay (pode mudar pra 800, 1200, etc)

        // === ATUALIZA O EMBED PRINCIPAL ===
        const embed = new EmbedBuilder()
            .setTitle("❯❯❯❯ " + s.title + " ⚠︎")
            .setDescription("⌞" + s.description + "⌝")
            .addFields(
                { name: "Data & Hora", value: `<t:${Math.floor(new Date(s.date)/1000)}:F>`, inline: false },
                { name: `Presença confirmada: (${s.players.length})`, value: s.players.length ? s.players.map(p => `<@${p}>`).join(", ") : "Ninguém ainda", inline: false },
                { name: `Não estarão presentes: (${s.no.length})`, value: s.no.length ? s.no.map(p => `<@${p}>`).join(", ") : "—", inline: false }
            )
            .setColor("#a229ff")
            .setFooter({ text: `Confirme a sua presença com os botões abaixo! — ID: ${s.id}`})
            .setThumbnail("https://files.catbox.moe/24n0rq.gif")
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`join_${s.id}`).setEmoji("✅").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId(`no_${s.id}`).setEmoji("❌").setStyle(ButtonStyle.Secondary)
        );

        await i.message.edit({ embeds: [embed], components: [row] });
    }
});

client.login(process.env.TOKEN);