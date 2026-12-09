package br.com.nilo.app.data

import kotlinx.serialization.Serializable

@Serializable
data class NiloTransaction(
    val id: String,
    val title: String,
    val amount: Double,
    val type: String, // 'receita', 'despesa', 'aporte'
    val category: String, // 'Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Investimentos', etc.
    val date: String, // YYYY-MM-DD
    val paid: Boolean = true
)

@Serializable
data class NiloAsset(
    val ticker: String,
    val name: String,
    val assetClass: String, // 'Ações', 'FIIs', 'Renda Fixa'
    val sector: String,
    val price: Double,
    val dayChangePct: Double = 0.0,
    val pl: Double = 0.0,
    val pvp: Double = 0.0,
    val dy12m: Double = 0.0,
    val roe: Double = 0.0,
    val sharesCount: Double = 0.0,
    val avgPrice: Double = 0.0
)

@Serializable
data class NiloGoal(
    val id: String,
    val name: String,
    val targetAmount: Double,
    val currentAmount: Double,
    val deadline: String // YYYY-MM
)

@Serializable
data class NiloLesson(
    val id: String,
    val title: String,
    val category: String,
    val readTime: String,
    val content: String,
    val completed: Boolean = false
)

@Serializable
data class NiloUserData(
    val userName: String = "Investidor Nilo",
    val cashBalance: Double = 5420.00,
    val monthlyContributionGoal: Double = 1500.00,
    val transactions: List<NiloTransaction> = emptyList(),
    val assets: List<NiloAsset> = emptyList(),
    val goals: List<NiloGoal> = emptyList(),
    val lessons: List<NiloLesson> = emptyList()
)
