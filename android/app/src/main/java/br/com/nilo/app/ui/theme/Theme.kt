package br.com.nilo.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Petroleo = Color(0xFF03454F)
val PetroleoMedio = Color(0xFF0E5A60)
val Acao = Color(0xFF007E89)
val Turquesa = Color(0xFF2A9D8F)
val Fundo = Color(0xFFF5F7F8)
val Superficie = Color(0xFFFFFFFF)
val SuperficieSuave = Color(0xFFE2EFEB)
val Texto = Color(0xFF0B2E33)
val TextoSecundario = Color(0xFF5E7F82)
val Positivo = Color(0xFF1F8A70)
val Negativo = Color(0xFFB84A4A)
val Dourado = Color(0xFFC9A24A)
val DouradoTexto = Color(0xFF7D5E13)

private val NiloLightColorScheme = lightColorScheme(
    primary = Petroleo,
    onPrimary = Color.White,
    primaryContainer = SuperficieSuave,
    onPrimaryContainer = Texto,
    secondary = Acao,
    onSecondary = Color.White,
    background = Fundo,
    onBackground = Texto,
    surface = Superficie,
    onSurface = Texto,
    surfaceVariant = SuperficieSuave,
    onSurfaceVariant = TextoSecundario,
    error = Negativo,
    onError = Color.White
)

@Composable
fun NiloTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = NiloLightColorScheme,
        content = content
    )
}
