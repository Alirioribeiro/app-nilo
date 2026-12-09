package br.com.nilo.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import br.com.nilo.app.data.NiloAsset
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.theme.*
import java.text.NumberFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InvestirScreen(data: NiloUserData, onUpdateData: (NiloUserData) -> Unit) {
 var showAddAssetDialog by remember { mutableStateOf(false) }
 val totalPortfolio = data.assets.sumOf { it.price * it.sharesCount }

 Scaffold(
  topBar = {
   TopAppBar(
    title = { Text("Carteira e Investimentos", fontWeight = FontWeight.Bold, color = Color.White) },
    colors = TopAppBarDefaults.topAppBarColors(containerColor = Petroleo)
   )
  },
  floatingActionButton = {
   FloatingActionButton(
    onClick = { showAddAssetDialog = true },
    containerColor = Acao,
    contentColor = Color.White
   ) {
    Icon(Icons.Default.Add, contentDescription = "Adicionar Ativo")
   }
  },
  containerColor = Fundo
) { padding ->
  Column(
   modifier = Modifier
    .fillMaxSize()
    .padding(padding)
    .padding(16.dp),
   verticalArrangement = Arrangement.spacedBy(16.dp)
  ) {
   // Portfolio Summary Card
   Card(
    modifier = Modifier.fillMaxWidth(),
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Superficie)
   ) {
    Column(modifier = Modifier.padding(20.dp)) {
     Text("Patrimônio Investido", fontSize = 13.sp, color = TextoSecundario)
     Spacer(modifier = Modifier.height(4.dp))
     Text(BRL.format(totalPortfolio), fontSize = 26.sp, fontWeight = FontWeight.Bold, color = Petroleo)
     Spacer(modifier = Modifier.height(12.dp))
     Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
      Text("Ativos na Carteira: ${data.assets.size}", fontSize = 13.sp, color = TextoSecundario)
      Text("Rentabilidade Média: +14.2% a.a.", fontSize = 13.sp, color = Positivo, fontWeight = FontWeight.SemiBold)
     }
    }
   }

   Text("Meus Ativos e Fundamentos", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Texto)

   LazyColumn(
    modifier = Modifier.fillMaxSize(),
    verticalArrangement = Arrangement.spacedBy(12.dp)
   ) {
    items(data.assets) { asset ->
     val positionValue = asset.price * asset.sharesCount
     Card(
      modifier = Modifier.fillMaxWidth(),
      shape = RoundedCornerShape(14.dp),
      colors = CardDefaults.cardColors(containerColor = Superficie)
     ) {
      Column(modifier = Modifier.padding(16.dp)) {
       Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
       ) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
         Box(
          modifier = Modifier
           .size(42.dp)
           .background(PetroleoSuave, shape = RoundedCornerShape(10.dp)),
          contentAlignment = Alignment.Center
         ) {
          Text(asset.ticker.take(3), fontWeight = FontWeight.Bold, fontSize = 13.sp, color = Petroleo)
         }
         Column {
          Text(asset.ticker, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Texto)
          Text(asset.name, fontSize = 12.sp, color = TextoSecundario)
         }
        }
        Column(horizontalAlignment = Alignment.End) {
         Text(BRL.format(positionValue), fontWeight = FontWeight.Bold, fontSize = 15.sp, color = Texto)
         Text("${asset.sharesCount.toInt()} un. • ${BRL.format(asset.price)}", fontSize = 12.sp, color = TextoSecundario)
        }
       }
       Spacer(modifier = Modifier.height(12.dp))
       HorizontalDivider(color = SuperficieSuave)
       Spacer(modifier = Modifier.height(8.dp))
       Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
       ) {
        FundMetric("P/L", if (asset.pl > 0) asset.pl.toString() else "—")
        FundMetric("P/VP", if (asset.pvp > 0) asset.pvp.toString() else "—")
        FundMetric("Div. Yield", "${asset.dy12m}%")
        FundMetric("ROE", if (asset.roe > 0) "${asset.roe}%" else "—")
       }
      }
     }
    }
   }
  }

  if (showAddAssetDialog) {
   AddAssetDialog(
    onDismiss = { showAddAssetDialog = false },
    onAdd = { newAsset ->
     val updated = data.assets + newAsset
     onUpdateData(data.copy(assets = updated))
     showAddAssetDialog = false
    }
   )
  }
 }
}

@Composable
fun FundMetric(label: String, value: String) {
 Column(horizontalAlignment = Alignment.CenterHorizontally) {
  Text(label, fontSize = 11.sp, color = TextoSecundario)
  Text(value, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = Texto)
}
}

@Composable
fun AddAssetDialog(onDismiss: () -> Unit, onAdd: (NiloAsset) -> Unit) {
 var ticker by remember { mutableStateOf("") }
 var name by remember { mutableStateOf("") }
 var priceStr by remember { mutableStateOf("") }
 var sharesStr by remember { mutableStateOf("") }

 AlertDialog(
  onDismissRequest = onDismiss,
  title = { Text("Adicionar Ativo", fontWeight = FontWeight.Bold) },
  text = {
   Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
    OutlinedTextField(
     value = ticker,
     onValueChange = { ticker = it.uppercase() },
     label = { Text("Ticker (Ex: PETR4)") },
     modifier = Modifier.fillMaxWidth()
    )
    OutlinedTextField(
     value = name,
     onValueChange = { name = it },
     label = { Text("Nome da Empresa/FII") },
     modifier = Modifier.fillMaxWidth()
    )
    OutlinedTextField(
     value = priceStr,
     onValueChange = { priceStr = it },
     label = { Text("Preço Atual (R$)") },
     modifier = Modifier.fillMaxWidth()
    )
    OutlinedTextField(
     value = sharesStr,
     onValueChange = { sharesStr = it },
     label = { Text("Quantidade de Cotas/Ações") },
     modifier = Modifier.fillMaxWidth()
    )
   }
  },
  confirmButton = {
   Button(onClick = {
    val price = priceStr.toDoubleOrNull() ?: 0.0
    val shares = sharesStr.toDoubleOrNull() ?: 0.0
    if (ticker.isNotBlank() && price > 0) {
     onAdd(
      NiloAsset(
       ticker = ticker,
       name = if (name.isNotBlank()) name else ticker,
       assetClass = "Ações",
       sector = "Geral",
       price = price,
       sharesCount = shares,
       dy12m = 7.5,
       pl = 8.5,
       pvp = 1.2
      )
     )
    }
   }) {
    Text("Adicionar")
   }
  },
  dismissButton = {
   TextButton(onClick = onDismiss) {
    Text("Cancelar")
   }
  }
 )
}

private val BRL = NumberFormat.getCurrencyInstance(Locale("pt", "BR"))
private val PetroleoSuave = Color(0xFFE2EFEB)
