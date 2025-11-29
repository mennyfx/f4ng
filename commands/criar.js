const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("criar")
        .setDescription("Cria uma sessão de RPG"),

    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId("modal_criar_sessao")
            .setTitle("Nova Sessão");

        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("nome_sessao").setLabel("Título da Sessão").setStyle(TextInputStyle.Short).setRequired(true)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("data_sessao").setLabel("Data (dd/mm/aaaa)").setStyle(TextInputStyle.Short).setRequired(true)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("horario_sessao").setLabel("Horário (hh:mm)").setStyle(TextInputStyle.Short).setRequired(true)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("descricao_sessao").setLabel("Descrição (opcional)").setStyle(TextInputStyle.Paragraph).setRequired(false))
        );

        await interaction.showModal(modal);
    }
};