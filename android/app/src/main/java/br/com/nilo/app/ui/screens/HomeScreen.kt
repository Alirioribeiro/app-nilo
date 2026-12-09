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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.theme.*
import java.text.NumberFormat
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(data: NiloUserData, onNavigateTab: (String) -> Unit) {
 BRL = NumberFormat.getCurrencyInstance(Locale("pt", "BR"))

 val totalAssetsValue = data.assets.sumOf { it.price * it.sharesCount }
 val totalPatrimony = totalAssetsValue + data.cashBalance
 val totalIncome = data.transactions.filter { it.type == "receita" }.sumOf { it.amount }
 val totalExpenses = data.transactions.filter { it.type == "despesa" }.sumOf { it.amount }
 val balance = totalIncome - totalExpenses

 LazyColumn(
  modifier = Modifier
   .fillMaxSize()
   .background(MaterialTheme.colorScheme.background),
  contentPadding = PaddingValues(16.dp),
  verticalArrangement = Arrangement.spacedBy(16.dp)
 ) {
  // Top Greeting Card
  item {
   Card(
    modifier = Modifier.fillMaxWidth(),
    shape = RoundedCornerShape(20.dp),
    colors = CardDefaults.cardColors(containerColor = Petroleo)
   ) {
    Column(
     modifier = Modifier
      .fillMaxWidth()
      .padding(20.dp)
    ) {
     Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
     ) {
      Column {
       Text(
        text = "Olá, ${data.userName}",
        color = Color.White.copy(alpha = 0.8f),
        fontSize = 14.dp.value.sp
       )
       Text(
        text = "Patrimônio Total",
        color = Color.White,
        fontSize = 22.sp,
        fontWeight = Bold
       )
      }
      IconButton(onClick = {}) {
       Icon(Icons.Default.Notifications, contentDescription = "Notificações", tint = Color.White)
      }
     }
     Spacer(modifier = Modifier.height(12.dp))
     Text(
      text = BRL.format(totalPatrimony),
      color = Color.White,
      fontSize = 32.sp,
      fontWeight = Bold
     )
     Spacer(modifier = Modifier.height(16.dp))
     Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween
     ) {
      Column {
       Text("Receitas (Mês)", color = Color.White.copy(alpha = 0.7f), fontSize = 12.sp)
       Text(BRL.format(totalIncome), color = Positivo, fontSize = 15.sp, fontWeight = SemiBold)
      }
      Column {
       Text("Despesas (Mês)", color = Color.White.copy(alpha = 0.7f), fontSize = 12.sp)
       Text(BRL.format(totalExpenses), color = Negativo, fontSize = 15.sp, fontWeight = SemiBold)
      }
      Column {
       Text("Saldo Livre", color = Color.White.copy(alpha = 0.7f), fontSize = 12.sp)
       Text(BRL.format(balance), color = Color.White, fontSize = 15.sp, fontWeight = SemiBold)
      }
     }
    }
   }
  }

  // Quick Access Grid
  item {
   Text("Acesso Rápido", fontSize = 18.sp, fontWeight = Bold, color = Texto)
   Spacer(modifier = Modifier.height(8.dp))
   Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(12.dp)
   ) {
    QuickActionButton(
     modifier = Modifier.weight(1f),
     icon = Icons.Default.Wallet,
     label = "Finanças",
     onClick = { onNavigateTab("financas") }
    )
    QuickActionButton(
     modifier = Modifier.weight(1f),
     icon = Icons.Default.TrendingUp,
     label = "Investir",
     onClick = { onNavigateTab("investir") }
    )
    QuickActionButton(
     modifier = Modifier.weight(1f),
     icon = Icons.Default.School,
     label = "Academia",
     onClick = { onNavigateTab("academia") }
    )
    QuickActionButton(
     modifier = Modifier.weight(1f),
     icon = Icons.Default.Calculate,
     label = "Calculadoras",
     onClick = { onNavigateTab("menu") }
    )
   }
  }

  // Financial Goals Summary
  item {
   Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
   ) {
    Text("Metas Patrimoniais", fontSize = 18.sp, fontWeight = Bold, color = Texto)
   }
   Spacer(modifier = Modifier.height(8.dp))
  }

  items(data.goals) { goal ->
   val progress = if (goal.targetAmount > 0) (goal.currentAmount / goal.targetAmount).coerceIn(0.0, 1.0) else 0.0
   Card(
    modifier = Modifier.fillMaxWidth(),
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = Superficie)
   ) {
    Column(modifier = Modifier.padding(16.dp)) {
     Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween
     ) {
      Text(goal.name, fontWeight = SemiBold, fontSize = 15.sp, color = Texto)
      Text("${(progress * 100).toInt()}%", fontWeight = Bold, color = Acao)
     }
     Spacer(modifier = Modifier.height(8.dp))
     LinearProgressIndicator(
      progress = { progress.toFloat() },
      modifier = Modifier
       .fillMaxWidth()
       .height(8.dp)
       .clip(RoundedCornerShape(4.dp)),
      color = Acao,
      trackColor = SuperficieSuave
     )
     Spacer(modifier = Modifier.height(8.dp))
     Row(
      modifier = Modifier.fillMaxWidth(),
      horizontalArrangement = Arrangement.SpaceBetween
     ) {
      Text(BRL.format(goal.currentAmount), fontSize = 13.sp, color = TextoSecundario)
      Text("Meta: ${BRL.format(goal.targetAmount)}", fontSize = 13.sp, color = TextoSecundario)
     }
    }
   }
  }

  // Recent Transactions Header
  item {
   Spacer(modifier = Modifier.height(4.dp))
   Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.SpaceBetween,
    verticalAlignment = Alignment.CenterVertically
   ) {
    Text("Últimas Transações", fontSize = 18.sp, fontWeight = Bold, color = Texto)
    TextButton(onClick = { onNavigateTab("financas") }) {
     Text("Ver todas", color = Acao)
    }
   }
  }

  items(data.transactions.take(4)) { tx ->
   Card(
    modifier = Modifier.fillMaxWidth(),
    shape = RoundedCornerShape(12.dp),
    colors = CardDefaults.cardColors(containerColor = Superficie)
   ) {
    Row(
     modifier = Modifier
      .fillMaxWidth()
      .padding(14.dp),
     horizontalArrangement = Arrangement.SpaceBetween,
     verticalAlignment = Alignment.CenterVertically
    ) {
     Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
      Box(
       modifier = Modifier
        .size(40.dp)
        .background(
         color = when (tx.type) {
          "receita" -> Positivo.copy(alpha = 0.15f)
          "aporte" -> Acao.copy(alpha = 0.15f)
          else -> Negativo.copy(alpha = 0.15f)
         },
         shape = RoundedCornerShape(10.dp)
        ),
       contentAlignment = Alignment.Center
      ) {
       Icon(
        imageVector = when (tx.type) {
         "receita" -> Icons.Default.ArrowDownward
         "aporte" -> Icons.Default.TrendingUp
         else -> Icons.Default.ArrowUpward
        },
        contentDescription = null,
        tint = when (tx.type) {
         "receita" -> Positivo
         "aporte" -> Acao
         else -> Negativo
        }
       )
      }
      Column {
       Text(tx.title, fontWeight = SemiBold, fontSize = 14.sp, color = Texto)
       Text("${tx.category} • ${tx.date}", fontSize = 12.sp, color = TextoSecundario)
      }
     }
     Text(
      text = "${if (tx.type == "despesa") "-" else "+"} ${BRL.format(tx.amount)}",
      fontWeight = Bold,
      fontSize = 14.sp,
      color = when (tx.type) {
       "receita" -> Positivo
       "aporte" -> Acao
       else -> Negativo
      }
     )
    }
   }
  }
 }
}

@Composable
fun QuickActionButton(modifier: Modifier = Modifier, icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, onClick: () -> Unit) {
 Surface(
  modifier = modifier,
  shape = RoundedCornerShape(16.dp),
  color = Superficie,
  onClick = onClick
 ) {
  Column(
   modifier = Modifier.padding(vertical = 16.dp, horizontal = 8.dp),
   horizontalAlignment = Alignment.CenterHorizontally,
   verticalArrangement = Arrangement.Center
  ) {
   Icon(icon, contentDescription = label, tint = Acao, modifier = Modifier.size(28.dp))
   Spacer(modifier = Modifier.height(8.dp))
   Text(label, fontSize = 12.sp, fontWeight = SemiBold, color = Texto)
  }
 }
}

private val BRL = NumberFormat.getCurrencyInstance(Locale("pt", "BR"))
private val Bold = FontWeight.Bold
private val SemiBold = FontWeight.SemiBold
