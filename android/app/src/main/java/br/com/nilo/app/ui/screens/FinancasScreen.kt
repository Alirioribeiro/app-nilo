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
import br.com.nilo.app.data.NiloTransaction
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.theme.*
import java.text.NumberFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FinancasScreen(data: NiloUserData, onUpdateData: (NiloUserData) -> Unit) {
 var showAddDialog by remember { mutableStateOf(false) }
 var selectedFilter by remember { mutableStateOf("todos") } // todos, receita, despesa

 val filteredTransactions = data.transactions.filter {
  when (selectedFilter) {
   "receita" -> it.type == "receita"
   "despesa" -> it.type == "despesa"
   else -> true
  }
 }

 Scaffold(
  topBar = {
   TopAppBar(
    title = { Text("Gestão Financeira", fontWeight = FontWeight.Bold, color = Color.White) },
    colors = TopAppBarDefaults.topAppBarColors(containerColor = Petroleo)
   )
  },
  floatingActionButton = {
   FloatingActionButton(
    onClick = { showAddDialog = true },
    containerColor = Acao,
    contentColor = Color.White
   ) {
    Icon(Icons.Default.Add, contentDescription = "Nova Transação")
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
   // Filter chips
   Row(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(8.dp)
   ) {
    FilterChip(
     selected = selectedFilter == "todos",
     onClick = { selectedFilter = "todos" },
     label = { Text("Todas") }
    )
    FilterChip(
     selected = selectedFilter == "receita",
     onClick = { selectedFilter = "receita" },
     label = { Text("Receitas") }
    )
    FilterChip(
     selected = selectedFilter == "despesa",
     onClick = { selectedFilter = "despesa" },
     label = { Text("Despesas") }
    )
   }

   LazyColumn(
    modifier = Modifier.fillMaxSize(),
    verticalArrangement = Arrangement.spacedBy(10.dp)
   ) {
    items(filteredTransactions) { tx ->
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
       Column {
        Text(tx.title, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = Texto)
        Text("${tx.category} • ${tx.date}", fontSize = 12.sp, color = TextoSecundario)
       }
       Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
         text = "${if (tx.type == "despesa") "-" else "+"} ${BRL.format(tx.amount)}",
         fontWeight = FontWeight.Bold,
         fontSize = 15.sp,
         color = if (tx.type == "receita") Positivo else if (tx.type == "aporte") Acao else Negativo
        )
        IconButton(onClick = {
         val updated = data.transactions.filter { it.id != tx.id }
         onUpdateData(data.copy(transactions = updated))
        }) {
         Icon(Icons.Default.Delete, contentDescription = "Excluir", tint = TextoSecundario, modifier = Modifier.size(18.dp))
        }
       }
      }
     }
    }
   }
  }

  if (showAddDialog) {
   AddTransactionDialog(
    onDismiss = { showAddDialog = false },
    onAdd = { newTx ->
     val updated = listOf(newTx) + data.transactions
     onUpdateData(data.copy(transactions = updated))
     showAddDialog = false
    }
   )
  }
 }
}

@Composable
fun AddTransactionDialog(onDismiss: () -> Unit, onAdd: (NiloTransaction) -> Unit) {
 var title by remember { mutableStateOf("") }
 var amountStr by remember { mutableStateOf("") }
 var type by remember { mutableStateOf("despesa") }
 var category by remember { mutableStateOf("Alimentação") }

 AlertDialog(
  onDismissRequest = onDismiss,
  title = { Text("Nova Transação", fontWeight = FontWeight.Bold) },
  text = {
   Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
    OutlinedTextField(
     value = title,
     onValueChange = { title = it },
     label = { Text("Descrição") },
     modifier = Modifier.fillMaxWidth()
    )
    OutlinedTextField(
     value = amountStr,
     onValueChange = { amountStr = it },
     label = { Text("Valor (R$)") },
     modifier = Modifier.fillMaxWidth()
    )
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
     Button(
      onClick = { type = "receita" },
      colors = ButtonDefaults.buttonColors(containerColor = if (type == "receita") Positivo else SuperficieSuave)
     ) {
      Text("Receita", color = if (type == "receita") Color.White else Texto)
     }
     Button(
      onClick = { type = "despesa" },
      colors = ButtonDefaults.buttonColors(containerColor = if (type == "despesa") Negativo else SuperficieSuave)
     ) {
      Text("Despesa", color = if (type == "despesa") Color.White else Texto)
     }
    }
   }
  },
  confirmButton = {
   Button(onClick = {
    val amount = amountStr.toDoubleOrNull() ?: 0.0
    if (title.isNotBlank() && amount > 0) {
     onAdd(
      NiloTransaction(
       id = UUID.randomUUID().toString(),
       title = title,
       amount = amount,
       type = type,
       category = category,
       date = "2026-12-08",
       paid = true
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
