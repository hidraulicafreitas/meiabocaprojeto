import goleiroImage from "../assets/goleiro.png"
import zagueiroImage from "../assets/zagueiro_default.png"
import lateralImage from "../assets/lateral.png"
import volanteImage from "../assets/volante.png"
import meiaImage from "../assets/meia.png"
import atacanteImage from "../assets/atacante.png"

export const getProfileImageByPosition = (position) => {
  switch (position) {
    case 'Goleiro':
      return goleiroImage
    case 'Zagueiro':
      return zagueiroImage
    case 'Lateral':
      return lateralImage
    case 'Volante':
      return volanteImage
    case 'Meia':
      return meiaImage
    case 'Atacante':
      return atacanteImage
    default:
      return null // Retorna null para que profileImageUrl seja usado como fallback
  }
}

