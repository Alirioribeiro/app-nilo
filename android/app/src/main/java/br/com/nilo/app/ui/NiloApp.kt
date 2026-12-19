package br.com.nilo.app.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import br.com.nilo.app.data.NiloRepository
import br.com.nilo.app.data.NiloUserData
import br.com.nilo.app.ui.screens.*
import br.com.nilo.app.ui.theme.*

sealed class Screen(val route: String, val title: String, val icon: ImageVector) {
 object Inicio : Screen("inicio", "Início", Icons.Default.Home)
 object Financas : Screen("financas", "Finanças", Icons.Default.List)
 object Investir : Screen("investir", "Investir", Icons.Default.Star)
 object Academia : Screen("academia", "Academia", Icons.Default.Info)
 object Operacoes : Screen("operacoes", "Operações", Icons.Default.Add)
 object Menu : Screen("menu", "Menu", Icons.Default.Settings)
}

@Composable
fun NiloApp(context: android.content.Context) {
 var userData by remember { mutableStateOf(NiloRepository.loadData(context)) }
 var currentRoute by rememberSaveable { mutableStateOf("inicio") }

 val items = listOf(
  Screen.Inicio,
  Screen.Financas,
  Screen.Operacoes,
  Screen.Investir,
  Screen.Academia
 )

 NiloTheme {
  Scaffold(
   bottomBar = {
    NavigationBar(
     containerColor = Superficie,
     contentColor = Color(0xFF1767BE)
    ) {
     items.forEach { screen ->
      NavigationBarItem(
       icon = { Icon(screen.icon, contentDescription = screen.title) },
       label = { Text(screen.title) },
       selected = currentRoute == screen.route,
       onClick = { currentRoute = screen.route },
       colors = NavigationBarItemDefaults.colors(
        selectedIconColor = Color(0xFF1767BE),
        selectedTextColor = Color(0xFF1767BE),
        unselectedIconColor = TextoSecundario,
        unselectedTextColor = TextoSecundario,
        indicatorColor = Color(0xFFE3F2FD)
       )
      )
     }
    }
   }
  ) { padding ->
   Box(modifier = Modifier.fillMaxSize().padding(padding)) {
    when (currentRoute) {
     "inicio" -> HomeScreen(userData, onNavigateTab = { currentRoute = it })
     "financas" -> FinancasScreen(userData, onUpdateData = { newData ->
      userData = newData
      NiloRepository.saveData(context, newData)
     })
     "investir" -> InvestirScreen(userData, onUpdateData = { newData ->
      userData = newData
      NiloRepository.saveData(context, newData)
     })
     "operacoes" -> InvestirScreen(userData, onUpdateData = { newData ->
      userData = newData
      NiloRepository.saveData(context, newData)
     }, initialPage = "lancamento", onExit = { currentRoute = "investir" })
     "academia" -> AcademiaScreen(userData, onUpdateData = { newData ->
      userData = newData
      NiloRepository.saveData(context, newData)
     })
     "menu" -> MenuScreen(userData, onResetData = {
      val fresh = NiloRepository.loadData(context)
      userData = fresh
      NiloRepository.saveData(context, fresh)
     })
    }
   }
  }
 }
}
