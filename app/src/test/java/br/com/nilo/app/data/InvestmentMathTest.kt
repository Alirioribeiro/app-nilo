package br.com.nilo.app.data

import org.junit.Assert.*
import org.junit.Test

class InvestmentMathTest {
    @Test fun valuation() {
        assertEquals(20.0, InvestmentMath.bazin(1.2,6.0)!!,0.000001)
        assertEquals(15.0, InvestmentMath.graham(2.0,5.0)!!,0.000001)
        assertNull(InvestmentMath.bazin(1.2,0.0))
        assertNull(InvestmentMath.graham(-2.0,5.0))
        assertEquals(37L,InvestmentMath.units(1000.0,26.7))
    }
    @Test fun tax() {
        assertEquals(480.0,InvestmentMath.tax(24500.0,3800.0,600.0,0.0,false)!!,0.001)
        assertEquals(0.0,InvestmentMath.tax(20000.0,3800.0,0.0,0.0,false)!!,0.001)
        assertEquals(640.0,InvestmentMath.tax(1000.0,3800.0,600.0,0.0,true)!!,0.001)
        assertEquals(470.0,InvestmentMath.tax(24500.0,3800.0,600.0,10.0,false)!!,0.001)
    }
    @Test fun buyAndSell() {
        val data=NiloUserData(assets=listOf(NiloAsset("TEST3","Teste","Ações","Geral",20.0,sharesCount=10.0,avgPrice=10.0)))
        val buy=InvestmentOp("1","TEST3","Ações","Compra","2026-12-19",10.0,20.0)
        val after=InvestmentMath.applyOperation(data,buy)!!
        assertEquals(15.0,after.assets.single().avgPrice,0.001)
        assertEquals(20.0,after.assets.single().sharesCount,0.001)
        assertNull(InvestmentMath.applyOperation(after,buy))
        val sell=buy.copy(id="2",type="Venda",quantity=3.0)
        val sold=InvestmentMath.applyOperation(after,sell)!!
        assertEquals(17.0,sold.assets.single().sharesCount,0.001)
        assertEquals(15.0,sold.assets.single().avgPrice,0.001)
        assertNull(InvestmentMath.applyOperation(sold,sell.copy(id="3",quantity=18.0)))
    }
    @Test fun dividendsAndAlerts() {
        val distribution=Distribution("1","TEST3","JCP","2026-12-01","2026-12-19",0.5,100.0,15.0)
        assertEquals(42.5,distribution.net,0.001)
        val alert=PriceAlert("1","TEST3","Subir para",12.0)
        assertTrue(InvestmentMath.alertReached(alert,12.0))
        assertFalse(InvestmentMath.alertReached(alert.copy(enabled=false),13.0))
    }
}
