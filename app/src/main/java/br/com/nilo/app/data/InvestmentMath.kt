package br.com.nilo.app.data

import kotlin.math.floor
import kotlin.math.sqrt
import kotlin.math.round

object InvestmentMath {
    fun valid(value: Double) = value.isFinite() && value >= 0.0
    fun bazin(annualDividend: Double, desiredYieldPct: Double): Double? =
        if (valid(annualDividend) && desiredYieldPct.isFinite() && desiredYieldPct > 0) annualDividend / (desiredYieldPct / 100.0) else null
    fun graham(eps: Double?, bookValue: Double?): Double? =
        if (eps != null && bookValue != null && eps.isFinite() && bookValue.isFinite() && eps > 0 && bookValue > 0) sqrt(22.5 * eps * bookValue) else null
    fun units(budget: Double, price: Double): Long =
        if (valid(budget) && price.isFinite() && price > 0) floor(budget / price).toLong() else 0L
    fun tax(sales: Double, profit: Double, losses: Double, withheld: Double, dayTrade: Boolean): Double? {
        if (!valid(sales) || !profit.isFinite() || !valid(losses) || !valid(withheld)) return null
        if (!dayTrade && sales <= 20000.0) return 0.0
        val base = (profit - losses).coerceAtLeast(0.0)
        return round((base * (if (dayTrade) 0.20 else 0.15) - withheld).coerceAtLeast(0.0) * 100) / 100
    }
    fun alertReached(alert: PriceAlert, price: Double): Boolean =
        alert.enabled && price.isFinite() && price > 0 &&
            (if (alert.direction == "Subir para") price >= alert.target else price <= alert.target)

    fun applyOperation(data: NiloUserData, operation: InvestmentOp): NiloUserData? {
        if (operation.ticker.isBlank() || !valid(operation.quantity) || operation.quantity <= 0 ||
            !valid(operation.price) || operation.price <= 0 || !valid(operation.costs) ||
            operation.type !in listOf("Compra", "Venda")) return null
        if (data.investmentOps.any { it.id == operation.id }) return null
        val asset = data.assets.firstOrNull { it.ticker == operation.ticker } ?: return null
        val buy = operation.type == "Compra"
        if (!buy && operation.quantity > asset.sharesCount) return null
        // Do not invent the cost basis of legacy positions.
        if (buy && asset.sharesCount > 0 && asset.avgPrice <= 0) return null
        val count = asset.sharesCount + if (buy) operation.quantity else -operation.quantity
        val average = if (count <= 0) 0.0 else if (buy)
            (asset.avgPrice * asset.sharesCount + operation.price * operation.quantity + operation.costs) / count
            else asset.avgPrice
        if (!count.isFinite() || !average.isFinite()) return null
        return data.copy(
            assets = data.assets.map { if (it.ticker == asset.ticker) it.copy(sharesCount = count, avgPrice = average) else it },
            investmentOps = listOf(operation) + data.investmentOps
        )
    }
}
