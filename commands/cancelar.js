const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("cancelar")
        .setDescription("Cancela uma sessão")
        .addStringOption(o => o.setName("id").setDescription("ID da sessão (no rodapé)").setRequired(true)),

    async execute(interaction, sessions, saveSessions) {
        const id = interaction.options.getString("id");
        const index = sessions.findIndex(s => s.id === id);
        if (index === -1) return interaction.reply({ content: "Sessão não encontrada.", ephemeral: true });

        const sessao = sessions[index];
        if (sessao.master !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({ content: "Só o mestre ou admin pode cancelar.", ephemeral: true });
        }

        sessions.splice(index, 1);
        saveSessions();
        await interaction.reply(`Sessão **${sessao.title}** cancelada!`);
    }
};  