package br.com.nilo.app.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import br.com.nilo.app.data.*
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID
import kotlin.math.max

private val Blue = Color(0xFF1767BE)
private val Sky = Color(0xFF2188DA)
private val LightBlue = Color(0xFFE3F2FD)
private val Green = Color(0xFF087D61)
private val Mint = Color(0xFFE9FAF3)
private val Bg = Color(0xFFF2F5F8)
private val Ink = Color(0xFF142331)
private val Muted = Color(0xFF526474)
private val Red = Color(0xFFB72C35)
private fun money(n: Double) = NumberFormat.getCurrencyInstance(Locale("pt","BR")).format(n)
private fun number(n: Double) = NumberFormat.getNumberInstance(Locale("pt","BR")).apply { maximumFractionDigits = 4 }.format(n)
private fun metric(n: Double?, suffix: String = "") = if (n == null || !n.isFinite() || n == 0.0) "—" else number(n) + suffix
private fun parse(s: String): Double? = s.trim().replace(",", ".").toDoubleOrNull()?.takeIf { it.isFinite() }
private fun positive(s: String) = parse(s)?.takeIf { it > 0 }
private fun nonnegative(s: String) = parse(s)?.takeIf { it >= 0 }
private fun today() = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
private fun dateValid(s: String): Boolean = try { s.matches(Regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")) && SimpleDateFormat("yyyy-MM-dd", Locale.US).apply { isLenient = false }.parse(s) != null } catch (_: Exception) { false }
private fun id() = UUID.randomUUID().toString()
private val classes = listOf("Ações", "FIIs", "Renda Fixa", "ETFs", "BDRs", "FIAGROs", "Cripto", "Opções")
private val destinations = listOf(
    "explorar" to "Explorar B3", "analise" to "Análise (Ficha & KPIs)", "comparador" to "Comparador",
    "proventos" to "Proventos (Data-Com)", "motor" to "Motor de Aportes", "renda" to "Renda Variável",
    "ir" to "IR Mensal de Ações", "alertas" to "Alertas de Preço", "lancamento" to "Lançamento"
)

@Composable
fun InvestirScreen(data: NiloUserData, onUpdateData: (NiloUserData) -> Unit, initialPage: String = "central", onExit: (() -> Unit)? = null) {
    var page by rememberSaveable(initialPage) { mutableStateOf(initialPage) }
    var selected by rememberSaveable { mutableStateOf("") }
    var prefill by rememberSaveable { mutableStateOf("") }
    var editor by remember { mutableStateOf(false) }
    var editAsset by remember { mutableStateOf<NiloAsset?>(null) }
    val go: (String) -> Unit = { page = it; prefill = "" }
    val back = { if (page == "central" || page == initialPage && initialPage != "central") onExit?.invoke() else { page = "central"; prefill = "" } }
    BackHandler(page != "central" || onExit != null) { back() }
    val title = destinations.firstOrNull { it.first == page }?.second ?: "Investir"
    MaterialTheme(colorScheme = lightColorScheme(primary = Blue, secondary = Green, background = Bg, surface = Color.White, onSurface = Ink)) {
        Column(Modifier.fillMaxSize().background(Bg)) {
            Row(Modifier.fillMaxWidth().background(Blue).padding(horizontal = 8.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                if (page != "central") IconButton(onClick = { back() }) { Icon(Icons.Default.ArrowBack, "Voltar", tint = Color.White) }
                Text(title, Modifier.weight(1f).padding(horizontal = 8.dp), color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                IconButton(onClick = { go("alertas") }) { Icon(Icons.Default.Notifications, "Alertas de preço", tint = Color.White) }
            }
            key(page) {
                Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    when (page) {
                        "central" -> Hub(data, go)
                        "explorar" -> Explore(data, onUpdateData, { selected = it; go("analise") }, { editAsset = null; editor = true })
                        "analise" -> Analysis(data, selected, { selected = it }, { editAsset = it; editor = true })
                        "comparador" -> Compare(data)
                        "proventos" -> Distributions(data, onUpdateData)
                        "motor" -> Contributions(data) { ticker, units -> selected = ticker; prefill = units.toString(); page = "lancamento" }
                        "renda" -> Trades(data) { selected = ""; go("lancamento") }
                        "ir" -> Tax(data, onUpdateData)
                        "alertas" -> Alerts(data, onUpdateData)
                        "lancamento" -> OperationForm(data, selected, prefill, onUpdateData, { go("renda") }, { editAsset = null; editor = true })
                    }
                    Spacer(Modifier.height(8.dp))
                }
            }
        }
    }
    if (editor) AssetEditor(editAsset, data, { editor = false }) { asset ->
        val newAssets = if (data.assets.any { it.ticker == asset.ticker }) data.assets.map { if (it.ticker == asset.ticker) asset else it } else data.assets + asset
        onUpdateData(data.copy(assets = newAssets))
        selected = asset.ticker
        editor = false
    }
}

@Composable private fun Panel(content: @Composable ColumnScope.() -> Unit) {
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), colors = CardDefaults.cardColors(containerColor = Color.White), elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
    }
}
@Composable private fun Label(s: String) { Text(s, fontSize = 13.sp, color = Muted) }
@Composable private fun Heading(s: String) { Text(s, fontWeight = FontWeight.Bold, fontSize = 17.sp, color = Blue) }
@Composable private fun Big(s: String, color: Color = Ink) { Text(s, fontWeight = FontWeight.Bold, fontSize = 23.sp, color = color) }
@Composable private fun Notice(s: String) { Text(s, fontSize = 13.sp, color = Muted) }
@Composable private fun Action(s: String, enabled: Boolean = true, click: () -> Unit) {
    Button(onClick = click, enabled = enabled, modifier = Modifier.fillMaxWidth().heightIn(min = 46.dp), colors = ButtonDefaults.buttonColors(containerColor = Sky), shape = RoundedCornerShape(24.dp)) { Text(s, fontWeight = FontWeight.SemiBold) }
}
@Composable private fun Field(label: String, value: String, change: (String) -> Unit, modifier: Modifier = Modifier.fillMaxWidth()) {
    OutlinedTextField(value, change, label = { Text(label) }, modifier = modifier, singleLine = true, shape = RoundedCornerShape(14.dp))
}
@Composable private fun Choices(options: List<String>, value: String, change: (String) -> Unit) {
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { item -> FilterChip(selected = value == item, onClick = { change(item) }, label = { Text(item) }) }
    }
}
@Composable private fun Pick(label: String, current: String, options: List<String>, change: (String) -> Unit, modifier: Modifier = Modifier.fillMaxWidth()) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedButton(onClick = { open = true }, modifier = Modifier.fillMaxWidth().heightIn(min = 50.dp), shape = RoundedCornerShape(14.dp)) {
            Text(label + ": " + (current.ifBlank { "Selecionar" }) + "  ▾")
        }
        DropdownMenu(expanded = open, onDismissRequest = { open = false }, modifier = Modifier.heightIn(max = 320.dp)) {
            options.forEach { option -> DropdownMenuItem(text = { Text(option) }, onClick = { change(option); open = false }) }
        }
    }
}
@Composable private fun Stat(label: String, value: String, modifier: Modifier = Modifier, color: Color = Ink) {
    Column(modifier.background(Bg, RoundedCornerShape(14.dp)).padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Label(label); Text(value, fontSize = 16.sp, fontWeight = FontWeight.Bold, color = color)
    }
}
@Composable private fun AssetPick(data: NiloUserData, selected: String, change: (String) -> Unit) {
    Pick("Ativo", selected, data.assets.map { it.ticker }.distinct(), change)
}
@Composable private fun Empty(message: String) { Notice(message) }

@Composable private fun Hub(data: NiloUserData, go: (String) -> Unit) {
    val held = data.assets.filter { it.sharesCount > 0 }
    val value = held.sumOf { it.price * it.sharesCount }
    val basisKnown = held.isNotEmpty() && held.all { it.avgPrice > 0 }
    val basis = held.sumOf { it.avgPrice * it.sharesCount }
    Panel {
        Label("Minha carteira • preços locais")
        Big(money(value), Blue)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Stat("Custo registrado", if (basisKnown) money(basis) else "—", Modifier.weight(1f))
            Stat("Variação não realizada", if (basisKnown) money(value-basis) else "—", Modifier.weight(1f), if (value >= basis) Green else Red)
        }
        Notice("Sem atualização automática de mercado. Confira a origem e a data dos preços.")
    }
    Heading("Navegar no mercado")
    destinations.forEach { (route, name) ->
        Card(Modifier.fillMaxWidth().clickable { go(route) }, shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = Color.White)) {
            Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(name, Modifier.weight(1f), fontWeight = FontWeight.SemiBold, color = Ink)
                Text("›", color = Blue, fontSize = 24.sp)
            }
        }
    }
    Heading("Posições registradas")
    if (held.isEmpty()) Empty("Registre um lançamento para montar sua carteira.")
    held.forEach { asset -> Panel { Row { Column(Modifier.weight(1f)) { Heading(asset.ticker); Label(number(asset.sharesCount) + " un. • " + money(asset.price)) }; Text(money(asset.price*asset.sharesCount), fontWeight = FontWeight.Bold) } } }
}

@Composable private fun Explore(data: NiloUserData, update: (NiloUserData) -> Unit, analyze: (String) -> Unit, add: () -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    var filter by rememberSaveable { mutableStateOf("Todos") }
    var sort by rememberSaveable { mutableStateOf("Ticker") }
    var ticker by rememberSaveable { mutableStateOf("") }
    var budget by rememberSaveable { mutableStateOf("") }
    val assets = data.assets.filter { (filter == "Todos" || it.assetClass == filter) && (it.ticker.contains(query, true) || it.name.contains(query, true) || it.sector.contains(query,true)) }
    val shown = if (sort == "Preço") assets.sortedBy { it.price } else assets.sortedBy { it.ticker }
    val selected = data.assets.firstOrNull { it.ticker == ticker }
    val units = InvestmentMath.units(nonnegative(budget) ?: 0.0, selected?.price ?: 0.0)
    Panel {
        Field("Procurar ativo, nome ou setor", query, { query = it })
        Choices(listOf("Todos") + classes, filter, { filter = it })
        Notice(shown.size.toString() + " ativos no catálogo local • " + data.radar.size + " no radar")
        Pick("Ordenar", sort, listOf("Ticker", "Preço"), { sort = it })
        Action("Cadastrar ou importar ativo manualmente", click = add)
    }
    Panel {
        Heading("Simulador rápido de compra")
        AssetPick(data, ticker, { ticker = it })
        Field("Valor disponível (R$)", budget, { budget = it })
        if (selected != null && nonnegative(budget) != null) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Stat("Quantidade", units.toString(), Modifier.weight(1f))
                Stat("Total estimado", money(units * selected.price), Modifier.weight(1f))
            }
            if (selected.dy12m > 0) Stat("Renda anual estimada pelo DY histórico", money(units * selected.price * selected.dy12m/100))
        }
        Notice("Estimativa sem taxas; não representa cotação em tempo real.")
    }
    Heading("Catálogo de ativos")
    if (shown.isEmpty()) Empty("Nenhum ativo encontrado no catálogo local.")
    shown.forEach { a ->
        Panel {
            Row { Column(Modifier.weight(1f)) { Heading(a.ticker); Label(a.name + " • " + a.assetClass) }; Text(money(a.price), fontWeight = FontWeight.Bold) }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Stat("P/L", metric(a.pl), Modifier.weight(1f)); Stat("P/VP", metric(a.pvp), Modifier.weight(1f)); Stat("DY 12M", metric(a.dy12m,"%"), Modifier.weight(1f))
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { analyze(a.ticker) }, modifier = Modifier.weight(1f)) { Text("Analisar") }
                OutlinedButton(onClick = { update(data.copy(radar = if (a.ticker in data.radar) data.radar - a.ticker else data.radar + a.ticker)) }, modifier = Modifier.weight(1f)) { Text(if (a.ticker in data.radar) "No radar ✓" else "+ Radar") }
            }
            TextButton(onClick = { ticker = a.ticker; budget = "" }) { Text("Selecionar para simular") }
        }
    }
}

@Composable private fun Analysis(data: NiloUserData, selected: String, select: (String) -> Unit, edit: (NiloAsset) -> Unit) {
    var dividend by rememberSaveable(selected) { mutableStateOf("") }
    var rate by rememberSaveable(selected) { mutableStateOf("6") }
    val a = data.assets.firstOrNull { it.ticker == selected }
    Panel {
        AssetPick(data, selected, select)
        if (a != null) {
            Row(Modifier.fillMaxWidth().background(LightBlue,RoundedCornerShape(12.dp)).padding(12.dp)) {
                Column(Modifier.weight(1f)) { Heading(a.ticker); Label(a.name + " • " + a.sector) }
                Column(horizontalAlignment = Alignment.End) { Big(money(a.price)); Label(a.quotedAt ?: "Data não informada") }
            }
            TextButton(onClick = { edit(a) }) { Text("Atualizar dados e indicadores locais") }
        } else Empty("Escolha um ativo do seu catálogo.")
    }
    if (a != null) {
        Panel {
            Heading("INDICADORES FUNDAMENTALISTAS")
            val metrics = listOf("P/L" to metric(a.pl), "P/VP" to metric(a.pvp), "DY 12M" to metric(a.dy12m,"%"), "ROE" to metric(a.roe,"%"), "ROIC" to metric(a.roic,"%"), "Marg. líq." to metric(a.netMargin,"%"), "Dív./EBITDA" to metric(a.debtEbitda,"x"), "LPA" to metric(a.eps), "VPA" to metric(a.bookValue))
            metrics.chunked(3).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { row.forEach { (name,value) -> Stat(name,value,Modifier.weight(1f)) } }
            }
            Notice("— = indicador indisponível ou não informado. Valide comparabilidade e período.")
        }
        Panel {
            Heading("Simulador Bazin & Graham")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Field("Dividendo anual (R$)",dividend,{ dividend = it },Modifier.weight(1f))
                Field("DY desejado (%)",rate,{ rate = it },Modifier.weight(1f))
            }
            val bazin = if (a.assetClass == "Ações") InvestmentMath.bazin(nonnegative(dividend) ?: -1.0, positive(rate) ?: 0.0) else null
            val graham = if (a.assetClass == "Ações") InvestmentMath.graham(a.eps,a.bookValue) else null
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Stat("Teto Bazin", bazin?.let { money(it) } ?: "—", Modifier.weight(1f),Green)
                Stat("Valor Graham", graham?.let { money(it) } ?: "—", Modifier.weight(1f),Blue)
            }
            if (bazin != null && bazin > 0 && a.price > 0) Notice("Margem sobre o teto Bazin: " + number((bazin-a.price)/bazin*100) + "%")
            Notice("Estimativas educacionais para ações; dependem dos dados inseridos. Não são recomendação de compra.")
        }
    }
}

@Composable private fun Compare(data: NiloUserData) {
    var first by rememberSaveable { mutableStateOf("") }; var second by rememberSaveable { mutableStateOf("") }
    var amount by rememberSaveable { mutableStateOf("") }
    val a = data.assets.firstOrNull { it.ticker == first }; val b = data.assets.firstOrNull { it.ticker == second }
    Panel {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Pick("Ativo A",first,data.assets.map { it.ticker },{ first=it },Modifier.weight(1f))
            Pick("Ativo B",second,data.assets.map { it.ticker },{ second=it },Modifier.weight(1f))
        }
        if (a == null || b == null || first == second) Empty("Selecione dois ativos diferentes.")
        else { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Stat(first,money(a.price),Modifier.weight(1f),Blue); Stat(second,money(b.price),Modifier.weight(1f),Green) } }
    }
    if (a != null && b != null && first != second) {
        val comparable = a.assetClass == b.assetClass && a.sector.equals(b.sector,true) && a.assetClass == "Ações" && a.sector.isNotBlank() && a.sector != "Geral"
        Panel {
            Heading("COMPARAÇÃO DE INDICADORES")
            if (!comparable) Notice("Classes/setores diferentes ou não identificados. Comparação apenas descritiva.")
            data class Item(val title:String,val x:Double?,val y:Double?,val lower:Boolean,val suffix:String="")
            val items = listOf(Item("P/L",a.pl,b.pl,true),Item("P/VP",a.pvp,b.pvp,true),Item("Dividend Yield",a.dy12m,b.dy12m,false,"%"),Item("ROE",a.roe,b.roe,false,"%"),Item("Margem líquida",a.netMargin,b.netMargin,false,"%"),Item("ROIC",a.roic,b.roic,false,"%"))
            var left = 0; var right = 0
            items.forEach { row ->
                val valid = comparable && row.x != null && row.y != null && row.x > 0 && row.y > 0 && row.x != row.y
                val winsLeft = valid && if (row.lower) row.x!! < row.y!! else row.x!! > row.y!!
                val winsRight = valid && !winsLeft
                if(winsLeft) left++; if(winsRight) right++
                Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
                    Text(metric(row.x,row.suffix) + if(winsLeft) " ✓" else "",Modifier.weight(1f),color=if(winsLeft) Blue else Ink,fontWeight=FontWeight.Bold)
                    Text(row.title,Modifier.weight(1.2f),fontSize=12.sp,color=Muted)
                    Text(metric(row.y,row.suffix) + if(winsRight) " ✓" else "",Modifier.weight(1f),color=if(winsRight) Green else Ink,fontWeight=FontWeight.Bold)
                }
                HorizontalDivider(color=Bg)
            }
            if(comparable) Notice("Indicadores favoráveis: " + first + " " + left + " × " + right + " " + second + ". Não determina qual ativo comprar.")
        }
        Panel {
            Heading("Simular aporte entre os dois")
            Field("Valor total (R$)",amount,{ amount=it })
            val budget = nonnegative(amount)
            if(budget != null) {
                val x=InvestmentMath.units(budget/2,a.price); val y=InvestmentMath.units(budget/2,b.price)
                Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) { Stat(first,x.toString()+" un.",Modifier.weight(1f),Blue); Stat(second,y.toString()+" un.",Modifier.weight(1f),Green) }
                Notice("Divisão 50/50 • saldo estimado: "+money(max(0.0,budget-x*a.price-y*b.price))+" • sem taxas")
            }
        }
    }
}

@Composable private fun Distributions(data: NiloUserData, update: (NiloUserData) -> Unit) {
    var filter by rememberSaveable { mutableStateOf("Todos") }; var ticker by rememberSaveable { mutableStateOf("") }; var type by rememberSaveable { mutableStateOf("Dividendo") }
    var gross by rememberSaveable { mutableStateOf("") }; var qty by rememberSaveable { mutableStateOf("") }; var tax by rememberSaveable { mutableStateOf("") }; var record by rememberSaveable { mutableStateOf(today()) }; var payment by rememberSaveable { mutableStateOf(today()) }
    val month = today().take(7); val shown=data.distributions.filter { filter=="Todos" || it.type==filter }.sortedBy { it.recordDate }
    val monthly=shown.filter { it.paymentDate.startsWith(month) }
    Panel {
        Label("Previsão líquida • "+month); Big(money(monthly.sumOf { it.net }),Green); Label(monthly.size.toString()+" proventos cadastrados")
        Choices(listOf("Todos","Dividendo","JCP","Rendimento FII"),filter,{filter=it})
    }
    Panel {
        Heading("+ Adicionar provento manual")
        Field("Ativo",ticker,{ticker=it.uppercase(Locale.ROOT)})
        Pick("Tipo",type,listOf("Dividendo","JCP","Rendimento FII"),{type=it;tax=""})
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) { Field("Bruto por unidade",gross,{gross=it},Modifier.weight(1f)); Field("Quantidade",qty,{qty=it},Modifier.weight(1f)) }
        Field("Retenção confirmada (%)",tax,{tax=it})
        Field("Data-com (AAAA-MM-DD)",record,{record=it})
        Field("Pagamento (AAAA-MM-DD)",payment,{payment=it})
        val g=positive(gross);val q=positive(qty);val t=nonnegative(tax)
        val valid=ticker.isNotBlank() && g!=null && q!=null && t!=null && t<=100 && dateValid(record) && dateValid(payment) && payment>=record
        if(valid) Big(money(g!!*q!!*(1-t!!/100)),Green)
        Notice("Informe a retenção do comunicado/informe oficial; não presumimos imposto zero nem taxa fixa de JCP.")
        Action("Adicionar e calcular líquido",valid) {
            update(data.copy(distributions=data.distributions+Distribution(id(),ticker.trim(),type,record,payment,g!!,q!!,t!!)));gross="";qty=""
        }
    }
    Heading("AGENDA DATA-COM")
    if(shown.isEmpty()) Empty("Sem proventos cadastrados.")
    shown.forEach { p -> Panel {
        Row { Column(Modifier.weight(1f)) { Heading(p.ticker+" • "+p.type); Label("Data-com "+p.recordDate); Label("Pgto "+p.paymentDate+" • "+number(p.quantity)+" un.") }; Big(money(p.net),Green) }
        TextButton(onClick={update(data.copy(distributions=data.distributions.filter { it.id!=p.id }))}) { Text("Remover") }
    } }
}

@Composable private fun Contributions(data: NiloUserData, launch: (String,Long)->Unit) {
    var amount by rememberSaveable { mutableStateOf("") }; var simulated by rememberSaveable { mutableStateOf(false) }
    val assets=data.assets.filter { it.sharesCount>0 && it.price>0 && it.assetClass in listOf("Ações","FIIs","ETFs","BDRs","FIAGROs") }
    val budget=nonnegative(amount)?:0.0;val total=assets.sumOf { it.price*it.sharesCount }
    val targetSum=assets.sumOf { it.targetPct?:0.0 }
    val explicit=assets.isNotEmpty()&&assets.all { it.targetPct!=null && it.targetPct>=0 && it.targetPct<=100 } && kotlin.math.abs(targetSum-100)<0.01
    val target:(NiloAsset)->Double={if(explicit) it.targetPct!! /100 else if(assets.isEmpty())0.0 else 1.0/assets.size}
    val deficits=assets.map { it to max(0.0,target(it)*(total+budget)-it.price*it.sharesCount) }.sortedByDescending { it.second }
    Panel {
        Heading("Nilo Fusion • Simulação de aporte")
        Field("Valor disponível (R$)",amount,{amount=it;simulated=false})
        Action("Simular",budget>0 && assets.isNotEmpty()) { simulated=true }
        Notice(if(explicit) "Metas de alocação cadastradas." else "Cenário de pesos iguais; configure metas na Análise. Não é recomendação.")
    }
    if(assets.isEmpty()) Empty("Cadastre posições e preços válidos para simular.")
    if(simulated) {
        Heading("Prioridade por distância da alocação")
        var remaining=budget
        deficits.forEach { (a,deficit) ->
            val units=InvestmentMath.units(minOf(remaining,deficit),a.price); val cost=units*a.price
            remaining=(remaining-cost).coerceAtLeast(0.0)
            Panel {
                Row { Column(Modifier.weight(1f)) { Heading(a.ticker); Label(a.name); Label("Meta "+number(target(a)*100)+"% • atual "+number(if(total>0) a.price*a.sharesCount/total*100 else 0.0)+"%") }; Column(horizontalAlignment=Alignment.End) { Text(money(cost),fontWeight=FontWeight.Bold); Label(units.toString()+" un.") } }
                Action("Revisar lançamento",units>0) { launch(a.ticker,units) }
            }
        }
        Notice("Saldo não alocado: "+money(remaining)+". Não executa ordens nem transfere dinheiro.")
    }
}

@Composable private fun Trades(data:NiloUserData, add:()->Unit) {
    var filter by rememberSaveable { mutableStateOf("Todas") }
    val month=today().take(7)
    val monthly=data.investmentOps.filter { it.date.startsWith(month) }
    Panel { Label("Volume operado no mês");Big(money(monthly.sumOf { it.quantity*it.price }),Blue);Label(monthly.size.toString()+" operações") }
    Choices(listOf("Todas","Compra","Venda","Opções"),filter,{filter=it})
    val shown=data.investmentOps.filter { filter=="Todas" || filter==it.type || filter=="Opções"&&it.assetClass=="Opções" }.sortedByDescending { it.date }
    if(shown.isEmpty()) Empty("Nenhuma operação registrada.")
    shown.forEach { op -> Panel { Row { Column(Modifier.weight(1f)) { Heading(op.ticker+" • "+op.type);Label(number(op.quantity)+" × "+money(op.price)+" / "+op.date) };Text(money(op.quantity*op.price),fontWeight=FontWeight.Bold,color=if(op.type=="Compra")Green else Blue) } } }
    Action("+ Registrar operação",click=add)
}

@Composable private fun OperationForm(data:NiloUserData, initial:String, prefill:String, update:(NiloUserData)->Unit, done:()->Unit, addAsset:()->Unit) {
    var ticker by rememberSaveable(initial) { mutableStateOf(initial) }; var type by rememberSaveable { mutableStateOf("Compra") }
    var quantity by rememberSaveable(prefill) { mutableStateOf(prefill) };var price by rememberSaveable(initial) { mutableStateOf(data.assets.firstOrNull { it.ticker==initial }?.price?.toString()?:"") }
    var costs by rememberSaveable { mutableStateOf("0") };var date by rememberSaveable { mutableStateOf(today()) };var error by rememberSaveable { mutableStateOf("") }
    val asset=data.assets.firstOrNull { it.ticker==ticker };val q=positive(quantity);val p=positive(price);val c=nonnegative(costs)
    val valid=asset!=null && q!=null && p!=null && c!=null && dateValid(date) && date<=today() && (asset.assetClass in listOf("Renda Fixa","Cripto") || q%1.0==0.0)
    Panel { Label("Carteira • valor das posições locais");Big(money(data.assets.sumOf { it.price*it.sharesCount }),Blue);Choices(listOf("Compra","Venda"),type,{type=it;error=""}) }
    Panel {
        AssetPick(data,ticker,{ticker=it;price=data.assets.firstOrNull { a->a.ticker==it }?.price?.toString()?:"";error=""})
        Label("Tipo de ativo: "+(asset?.assetClass?:"—"))
        TextButton(onClick=addAsset){Text("+ Cadastrar ativo")}
        Field("Data da transação (AAAA-MM-DD)",date,{date=it})
        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){Field("Quantidade",quantity,{quantity=it},Modifier.weight(1f));Field("Preço (R$)",price,{price=it},Modifier.weight(1f))}
        Field("Outros custos (R$)",costs,{costs=it})
        if(valid) Stat("Valor total",money(q!!*p!! + (if(type=="Compra") c!! else -c!!)))
        if(error.isNotBlank()) Text(error,color=Red)
        Notice("Registro manual da carteira. Não envia ordens nem movimenta o saldo de contas.")
        Action("+ Adicionar lançamento",valid) {
            val operation=InvestmentOp(id(),asset!!.ticker,asset.assetClass,type,date,q!!,p!!,c!!)
            val result=InvestmentMath.applyOperation(data,operation)
            if(result==null)error="Confira quantidade disponível ou preço médio anterior." else { update(result);done() }
        }
        TextButton(onClick=done){Text("Cancelar")}
    }
}

@Composable private fun Tax(data:NiloUserData, update:(NiloUserData)->Unit) {
    var mode by rememberSaveable { mutableStateOf("Swing Trade") };var sales by rememberSaveable { mutableStateOf("") };var profit by rememberSaveable { mutableStateOf("") };var losses by rememberSaveable { mutableStateOf("0") };var irrf by rememberSaveable { mutableStateOf("0") };var month by rememberSaveable { mutableStateOf(today().take(7)) }
    var estimate by rememberSaveable { mutableStateOf<Double?>(null) }
    val s=nonnegative(sales);val p=parse(profit);val l=nonnegative(losses);val w=nonnegative(irrf);val day=mode=="Day Trade"
    val valid=s!=null&&p!=null&&l!=null&&w!=null&&dateValid(month+"-01")&&month<=today().take(7)
    Panel {
        Label("Ações à vista • operações comuns");Big("R$ 20.000,00",Blue)
        Notice(if(day) "Day trade não usa essa faixa de isenção." else if(s==null)"Informe as vendas totais de ações no mês." else if(s<=20000)"Vendas dentro do limite da isenção de operações comuns." else "Vendas acima do limite de isenção.")
    }
    Panel {
        Choices(listOf("Swing Trade","Day Trade"),mode,{mode=it;estimate=null})
        Field("Competência (AAAA-MM)",month,{month=it;estimate=null})
        Field("Vendas no mês (R$)",sales,{sales=it;estimate=null})
        Field("Lucro líquido (R$)",profit,{profit=it;estimate=null})
        Field("Prejuízo compensável da mesma modalidade",losses,{losses=it;estimate=null})
        Field("IRRF compensável (R$)",irrf,{irrf=it;estimate=null})
        Action("Calcular IR estimado",valid){estimate=InvestmentMath.tax(s!!,p!!,l!!,w!!,day)}
        Notice("Simulação manual para pessoa física, ações à vista, sem outros ativos ou operações. Não gera DARF; confira dados, compensações e regras vigentes da Receita Federal.")
    }
    estimate?.let { result -> Panel {
        Heading("IR estimado");Big(money(result),if(result>0)Ink else Green)
        Label("Base após prejuízo: "+money(if(!day&&s!!<=20000)0.0 else max(0.0,p!!-l!!)))
        Action("Salvar simulação",data.taxSimulations.none { it.month==month&&it.mode==mode&&it.sales==s&&it.profit==p&&it.losses==l&&it.withheld==w }){update(data.copy(taxSimulations=listOf(TaxSimulation(id(),month,mode,s!!,p!!,l!!,w!!,result))+data.taxSimulations))}
    } }
    Heading("SIMULAÇÕES SALVAS")
    data.taxSimulations.forEach { sim -> Panel { Row { Column(Modifier.weight(1f)){Heading(sim.month);Label(sim.mode+" • "+money(sim.sales)+" em vendas")};Big(money(sim.estimate),Green) };TextButton(onClick={update(data.copy(taxSimulations=data.taxSimulations.filter { it.id!=sim.id }))}){Text("Excluir")} } }
}

@Composable private fun Alerts(data:NiloUserData, update:(NiloUserData)->Unit) {
    var ticker by rememberSaveable { mutableStateOf("") };var direction by rememberSaveable { mutableStateOf("Subir para") };var target by rememberSaveable { mutableStateOf("") }
    Panel { Big(data.priceAlerts.count { it.enabled }.toString()+" alertas ativos",Blue);Notice("Verificação com o último preço local informado. Sem notificações em segundo plano ou monitoramento em tempo real.") }
    data.priceAlerts.forEach { alert ->
        val asset=data.assets.firstOrNull { it.ticker==alert.ticker }
        Panel {
            Row(verticalAlignment=Alignment.CenterVertically){Column(Modifier.weight(1f)){Heading(alert.ticker);Label(alert.direction+" "+money(alert.target)); if(asset!=null) Label(if(InvestmentMath.alertReached(alert,asset.price))"Alvo alcançado no preço local" else "Último preço: "+money(asset.price))};Switch(alert.enabled,{ checked->update(data.copy(priceAlerts=data.priceAlerts.map { if(it.id==alert.id)it.copy(enabled=checked) else it }))})}
            TextButton(onClick={update(data.copy(priceAlerts=data.priceAlerts.filter { it.id!=alert.id }))}) { Text("Remover") }
        }
    }
    Panel { Heading("Novo alerta"); AssetPick(data,ticker,{ticker=it});Choices(listOf("Subir para","Cair para"),direction,{direction=it});Field("Preço alvo (R$)",target,{target=it})
        val p=positive(target);Action("Criar alerta",ticker.isNotBlank()&&p!=null&&data.priceAlerts.none { it.ticker==ticker&&it.direction==direction&&it.target==p }){update(data.copy(priceAlerts=data.priceAlerts+PriceAlert(id(),ticker,direction,p!!)));target=""}
    }
}

@Composable private fun AssetEditor(asset:NiloAsset?, data:NiloUserData, close:()->Unit, save:(NiloAsset)->Unit) {
    var ticker by remember { mutableStateOf(asset?.ticker?:"") };var name by remember { mutableStateOf(asset?.name?:"") };var cls by remember { mutableStateOf(asset?.assetClass?:"Ações") };var sector by remember { mutableStateOf(asset?.sector?:"") };var price by remember { mutableStateOf(asset?.price?.toString()?:"") };var date by remember { mutableStateOf(asset?.quotedAt?:today()) }
    val labels=listOf("P/L","P/VP","DY 12M (%)","ROE (%)","ROIC (%)","Margem líquida (%)","Dívida/EBITDA","LPA","VPA","Meta de alocação (%)")
    val initial=listOf(asset?.pl,asset?.pvp,asset?.dy12m,asset?.roe,asset?.roic,asset?.netMargin,asset?.debtEbitda,asset?.eps,asset?.bookValue,asset?.targetPct)
    val values=remember { mutableStateListOf<String>().apply { addAll(initial.map{it?.toString()?:""}) } }
    val valid=ticker.isNotBlank()&&name.isNotBlank()&&positive(price)!=null&&dateValid(date)&&date<=today()&&values.all{it.isBlank()||parse(it)!=null}&&(values[9].isBlank()||(parse(values[9])?.let { it in 0.0..100.0 } == true)) && (asset!=null||data.assets.none { it.ticker.equals(ticker.trim(),true) })
    AlertDialog(onDismissRequest=close,title={Text(if(asset==null)"Cadastrar ativo" else "Atualizar dados locais")},text={
        Column(Modifier.heightIn(max=480.dp).verticalScroll(rememberScrollState()),verticalArrangement=Arrangement.spacedBy(8.dp)) {
            if(asset==null)Field("Ticker",ticker,{ticker=it.uppercase(Locale.ROOT)})
            Field("Nome",name,{name=it}); Pick("Classe",cls,classes,{cls=it});Field("Setor",sector,{sector=it});Field("Preço (R$)",price,{price=it});Field("Data do preço (AAAA-MM-DD)",date,{date=it})
            labels.forEachIndexed { i,label->Field(label,values[i],{values[i]=it}) }
            Notice("Preencha os indicadores somente com dados conferidos. Campos em branco = indisponíveis.")
        }
    },confirmButton={Button(onClick={
        val current=asset?:NiloAsset(ticker.trim(),name,cls,sector,positive(price)!!)
        save(current.copy(name=name,assetClass=cls,sector=sector,price=positive(price)!!,quotedAt=date,pl=parse(values[0])?:0.0,pvp=parse(values[1])?:0.0,dy12m=parse(values[2])?:0.0,roe=parse(values[3])?:0.0,roic=parse(values[4]),netMargin=parse(values[5]),debtEbitda=parse(values[6]),eps=parse(values[7]),bookValue=parse(values[8]),targetPct=parse(values[9])))
    },enabled=valid){Text("Salvar")}},dismissButton={TextButton(onClick=close){Text("Cancelar")}})
}
