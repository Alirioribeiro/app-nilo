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

    private fun defaultData(): NiloUserData = NiloUserData(
            userName = "Investidor Nilo",
            cashBalance = 0.0,
            monthlyContributionGoal = 0.0,
            lessons = listOf(
                NiloLesson("l1", "Fundamentos da Análise Fundamentalista", "Ações", "8 min", "Aprenda a avaliar lucros, margens, ROE e endividamento antes de comprar uma ação.", true),
                NiloLesson("l2", "Como Escolher FIIs de Tijolo e Papel", "FIIs", "10 min", "Entenda os indicadores essenciais para montar uma carteira geradora de renda passiva mensal.", false),
                NiloLesson("l3", "Rebalanceamento Inteligente de Aportes", "Estratégia", "6 min", "Descubra como alocar novos aportes nos ativos mais descontados da sua carteira.", false)
            )
        )
}
