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
import br.com.nilo.app.data.NiloLesson
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AcademiaScreen(data: NiloUserData, onUpdateData: (NiloUserData) -> Unit) {
 var selectedLesson by remember { mutableStateOf<NiloLesson?>(null) }

 Scaffold(
  topBar = {
   TopAppBar(
    title = { Text("Academia Nilo • Educação", fontWeight = FontWeight.Bold, color = Color.White) },
    colors = TopAppBarDefaults.topAppBarColors(containerColor = Petroleo)
   )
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
   Card(
    modifier = Modifier.fillMaxWidth(),
    shape = RoundedCornerShape(16.dp),
    colors = CardDefaults.cardColors(containerColor = SuperficieSuave)
   ) {
    Row(
     modifier = Modifier.padding(16.dp),
     verticalAlignment = Alignment.CenterVertically,
     horizontalArrangement = Arrangement.spacedBy(16.dp)
    ) {
     Icon(Icons.Default.School, contentDescription = null, tint = Petroleo, modifier = Modifier.size(36.dp))
     Column {
      Text("Trilha do Investidor Consciente", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = Texto)
      Text("Aprenda a investir com segurança, analisar empresas e construir renda passiva.", fontSize = 13.sp, color = TextoSecundario)
     }
    }
   }

   Text("Módulos Disponíveis", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Texto)

   LazyColumn(
    modifier = Modifier.fillMaxSize(),
    verticalArrangement = Arrangement.spacedBy(12.dp)
   ) {
    items(data.lessons) { lesson ->
     Card(
      modifier = Modifier.fillMaxWidth(),
      shape = RoundedCornerShape(14.dp),
      colors = CardDefaults.cardColors(containerColor = Superficie),
      onClick = { selectedLesson = lesson }
     ) {
      Row(
       modifier = Modifier
        .fillMaxWidth()
        .padding(16.dp),
       horizontalArrangement = Arrangement.SpaceBetween,
       verticalAlignment = Alignment.CenterVertically
      ) {
       Column(modifier = Modifier.weight(1f)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
         Badge(containerColor = Acao.copy(alpha = 0.15f)) {
          Text(lesson.category, color = Acao, fontSize = 11.sp, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
         }
         Text(lesson.readTime, fontSize = 12.sp, color = TextoSecundario)
        }
        Spacer(modifier = Modifier.height(6.dp))
        Text(lesson.title, fontWeight = FontWeight.Bold, fontSize = 15.sp, color = Texto)
       }
       Icon(
        imageVector = if (lesson.completed) Icons.Default.CheckCircle else Icons.Default.PlayCircle,
        contentDescription = null,
        tint = if (lesson.completed) Positivo else Acao,
        modifier = Modifier.size(32.dp)
       )
      }
     }
    }
   }
  }

  selectedLesson?.let { lesson ->
   AlertDialog(
    onDismissRequest = { selectedLesson = null },
    title = { Text(lesson.title, fontWeight = FontWeight.Bold) },
    text = {
     Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
      Text(lesson.content, fontSize = 14.sp, color = Texto)
     }
    },
    confirmButton = {
     Button(onClick = {
      val updatedLessons = data.lessons.map {
       if (it.id == lesson.id) it.copy(completed = true) else it
      }
      onUpdateData(data.copy(lessons = updatedLessons))
      selectedLesson = null
     }) {
      Text(if (lesson.completed) "Fechar" else "Concluir Aula")
     }
    }
   )
  }
 }
}
