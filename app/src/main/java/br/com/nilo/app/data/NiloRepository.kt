package br.com.nilo.app.data

import android.content.Context
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

object NiloRepository {
    private const val FILE_NAME = "nilo_state.json"
    private val json = Json { ignoreUnknownKeys = true; prettyPrint = true }

    fun loadData(context: Context): NiloUserData {
        try {
            val file = File(context.filesDir, FILE_NAME)
            if (file.exists()) {
                val text = file.readText()
                return json.decodeFromString<NiloUserData>(text)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
        return defaultData()
    }

    fun saveData(context: Context, data: NiloUserData) {
        try {
            val file = File(context.filesDir, FILE_NAME)
            val text = json.encodeToString(data)
            file.writeText(text)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun defaultData(): NiloUserData {
        return NiloUserData(
            userName = "Alirio Ribeiro",
            cashBalance = 6420.50,
            monthlyContributionGoal = 2000.00,
            transactions = listOf(
                NiloTransaction("1", "Salário Mensal", 8500.00, "receita", "Salário", "2026-12-05", true),
                NiloTransaction("2", "Aluguel Apartamento", 2400.00, "despesa", "Moradia", "2026-12-06", true),
                NiloTransaction("3", "Supermercado Semanal", 450.00, "despesa", "Alimentação", "2026-12-07", true),
                NiloTransaction("4", "Aporte Ações ITSA4", 1000.00, "aporte", "Investimentos", "2026-12-08", true)
            ),
            assets = listOf(
                NiloAsset("ITSA4", "Itaúsa PN", "Ações", "Bancos e Financeiro", 11.25, 1.2, 8.4, 1.1, 7.8, 16.5, 500.0, 10.50),
                NiloAsset("VALE3", "Vale ON", "Ações", "Mineração", 62.40, -0.8, 5.2, 1.3, 9.5, 18.2, 150.0, 60.10),
                NiloAsset("KNRI11", "Kinea Renda Imobiliária", "FIIs", "FII Híbrido", 158.50, 0.4, 0.0, 0.95, 9.2, 0.0, 80.0, 155.00),
                NiloAsset("MXRF11", "Maxi Renda FII", "FIIs", "FII Papel", 10.42, 0.1, 0.0, 1.01, 11.5, 0.0, 2000.0, 10.20),
                NiloAsset("TESOURO", "Tesouro IPCA+ 2035", "Renda Fixa", "Títulos Públicos", 1180.00, 0.2, 0.0, 0.0, 6.8, 0.0, 10.0, 1120.00)
            ),
            goals = listOf(
                NiloGoal("g1", "Reserva de Emergência", 30000.0, 24500.0, "2027-12"),
                NiloGoal("g2", "Liberdade Financeira (R$ 5k/mês)", 600000.0, 128000.0, "2032-12")
            ),
            lessons = listOf(
                NiloLesson("l1", "Fundamentos da Análise Fundamentalista", "Ações", "8 min", "Aprenda a avaliar lucros, margens, ROE e endividamento antes de comprar uma ação.", true),
                NiloLesson("l2", "Como Escolher FIIs de Tijolo e Papel", "FIIs", "10 min", "Entenda os indicadores essenciais para montar uma carteira geradora de renda passiva mensal.", false),
                NiloLesson("l3", "Rebalanceamento Inteligente de Aportes", "Estratégia", "6 min", "Descubra como alocar novos aportes nos ativos mais descontados da sua carteira.", false)
            )
        )
    }
}
