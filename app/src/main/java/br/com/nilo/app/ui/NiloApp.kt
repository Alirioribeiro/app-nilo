package br.com.nilo.app.ui

import androidx.compose.foundation.layout.Box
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
 object Menu : Screen("menu", "Menu", Icons.Default.Settings)
}

@Composable
fun NiloApp(context: android.content.Context) {
 var userData by remember { mutableStateOf(NiloRepository.loadData(context)) }
 var currentRoute by remember { mutableStateOf("inicio") }

 val items = listOf(
  Screen.Inicio,
  Screen.Financas,
  Screen.Investir,
  Screen.Academia,
  Screen.Menu
 )

 NiloTheme {
  Scaffold(
   bottomBar = {
    NavigationBar(
     containerColor = Superficie,
     contentColor = Petroleo
    ) {
     items.forEach { screen ->
      NavigationBarItem(
       icon = { Icon(screen.icon, contentDescription = screen.title) },
       label = { Text(screen.title) },
       selected = currentRoute == screen.route,
       onClick = { currentRoute = screen.route },
       colors = NavigationBarItemDefaults.colors(
        selectedIconColor = Petroleo,
        selectedTextColor = Petroleo,
        unselectedIconColor = TextoSecundario,
        unselectedTextColor = TextoSecundario,
        indicatorColor = SuperficieSuave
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
