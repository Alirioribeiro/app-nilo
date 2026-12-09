package br.com.nilo.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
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
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.theme.*
import java.text.NumberFormat
import java.util.*
import kotlin.math.pow

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MenuScreen(data: NiloUserData, onResetData: () -> Unit) {
 var showCalculator by remember { mutableStateOf(false) }
 var calcPrincipal by remember { mutableStateOf("10000") }
 var calcMonthly by remember { mutableStateOf("1000") }
 var calcYears by remember { mutableStateOf("10") }
 var calcRate by remember { mutableStateOf("10") }
 var calcResult by remember { mutableStateOf<Double?>(null) }

 Scaffold(
  topBar = {
   TopAppBar(
    title = { Text("Menu e Ferramentas", fontWeight = FontWeight.Bold, color = Color.White) },
    colors = TopAppBarDefaults.topAppBarColors(containerColor = Petroleo)
   )
  },
  containerColor = Fundo
) { padding ->
  LazyColumn(
   modifier = Modifier
    .fillMaxSize()
    .padding(padding)
    .padding(16.dp),
   verticalArrangement = Arrangement.spacedBy(16.dp)
  ) {
   item {
    Card(
     modifier = Modifier.fillMaxWidth(),
     shape = RoundedCornerShape(16.dp),
     colors = CardDefaults.cardColors(containerColor = Superficie)
    ) {
     Column(modifier = Modifier.padding(16.dp)) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
       Icon(Icons.Default.Person, contentDescription = null, tint = Acao, modifier = Modifier.size(32.dp))
       Column {
        Text(data.userName, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Texto)
        Text("Perfil de Investidor • Estratégia Híbrida", fontSize = 13.sp, color = TextoSecundario)
       }
      }
     }
    }
   }

   item {
    Text("Ferramentas e Simuladores", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Texto)
   }

   item {
    Card(
     modifier = Modifier.fillMaxWidth(),
     shape = RoundedCornerShape(14.dp),
     colors = CardDefaults.cardColors(containerColor = Superficie),
     onClick = { showCalculator = true }
    ) {
     Row(
      modifier = Modifier
       .fillMaxWidth()
       .padding(16.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween
     ) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
       Icon(Icons.Default.Calculate, contentDescription = null, tint = Acao)
       Column {
        Text("Calculadora de Juros Compostos", fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = Texto)
        Text("Simule o crescimento do seu patrimônio no tempo", fontSize = 12.sp, color = TextoSecundario)
       }
      }
      Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextoSecundario)
     }
    }
   }

   item {
    Spacer(modifier = Modifier.height(8.dp))
    Button(
     onClick = onResetData,
     modifier = Modifier.fillMaxWidth(),
     colors = ButtonDefaults.buttonColors(containerColor = Negativo)
    ) {
     Icon(Icons.Default.Refresh, contentDescription = null)
     Spacer(modifier = Modifier.width(8.dp))
     Text("Restaurar Dados Padrão")
    }
   }
  }

  if (showCalculator) {
   AlertDialog(
    onDismissRequest = { showCalculator = false },
    title = { Text("Simulador de Juros Compostos", fontWeight = FontWeight.Bold) },
    text = {
     Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
      OutlinedTextField(
       value = calcPrincipal,
       onValueChange = { calcPrincipal = it },
       label = { Text("Valor Inicial (R$)") },
       modifier = Modifier.fillMaxWidth()
      )
      OutlinedTextField(
       value = calcMonthly,
       onValueChange = { calcMonthly = it },
       label = { Text("Aporte Mensal (R$)") },
       modifier = Modifier.fillMaxWidth()
      )
      OutlinedTextField(
       value = calcYears,
       onValueChange = { calcYears = it },
       label = { Text("Prazo (Anos)") },
       modifier = Modifier.fillMaxWidth()
      )
      OutlinedTextField(
       value = calcRate,
       onValueChange = { calcRate = it },
       label = { Text("Taxa Anual (% a.a.)") },
       modifier = Modifier.fillMaxWidth()
      )

      calcResult?.let { res ->
       Spacer(modifier = Modifier.height(8.dp))
       Text("Montante Acumulado: ${BRL.format(res)}", fontWeight = FontWeight.Bold, color = Acao, fontSize = 16.sp)
      }
     }
    },
    confirmButton = {
     Button(onClick = {
      val p = calcPrincipal.toDoubleOrNull() ?: 0.0
      val pmt = calcMonthly.toDoubleOrNull() ?: 0.0
      val years = calcYears.toDoubleOrNull() ?: 1.0
      val rAnnual = (calcRate.toDoubleOrNull() ?: 10.0) / 100.0
      val rMonthly = rAnnual / 12.0
      val months = (years * 12).toInt()

      var total = p
      for (i in 0 until months) {
       total = (total + pmt) * (1.0 + rMonthly)
      }
      calcResult = total
     }) {
      Text("Calcular")
     }
    },
    dismissButton = {
     TextButton(onClick = { showCalculator = false }) {
      Text("Fechar")
     }
    }
   )
  }
 }
}

private val BRL = NumberFormat.getCurrencyInstance(Locale("pt", "BR"))
