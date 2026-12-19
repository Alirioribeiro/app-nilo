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
    val avgPrice: Double = 0.0,
    val roic: Double? = null,
    val netMargin: Double? = null,
    val debtEbitda: Double? = null,
    val eps: Double? = null,
    val bookValue: Double? = null,
    val targetPct: Double? = null,
    val quotedAt: String? = null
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
    val cashBalance: Double = 0.0,
    val monthlyContributionGoal: Double = 0.0,
    val transactions: List<NiloTransaction> = emptyList(),
    val assets: List<NiloAsset> = emptyList(),
    val goals: List<NiloGoal> = emptyList(),
    val lessons: List<NiloLesson> = emptyList(),
    val investmentOps: List<InvestmentOp> = emptyList(),
    val distributions: List<Distribution> = emptyList(),
    val priceAlerts: List<PriceAlert> = emptyList(),
    val taxSimulations: List<TaxSimulation> = emptyList(),
    val radar: List<String> = emptyList()
)

@Serializable
data class InvestmentOp(
    val id: String, val ticker: String, val assetClass: String,
    val type: String, val date: String, val quantity: Double,
    val price: Double, val costs: Double = 0.0
)
@Serializable
data class Distribution(
    val id: String, val ticker: String, val type: String,
    val recordDate: String, val paymentDate: String,
    val grossPerUnit: Double, val quantity: Double, val withholdingPct: Double
) {
    val net: Double get() = grossPerUnit * quantity * (1.0 - withholdingPct / 100.0)
}
@Serializable
data class PriceAlert(
    val id: String, val ticker: String, val direction: String,
    val target: Double, val enabled: Boolean = true
)
@Serializable
data class TaxSimulation(
    val id: String, val month: String, val mode: String,
    val sales: Double, val profit: Double, val losses: Double,
    val withheld: Double, val estimate: Double
)
