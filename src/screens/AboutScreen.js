import React from 'react';
import { Text, View } from 'react-native';
import { PBKDF2_ITERATIONS } from '../crypto';
import { C, Card, s } from '../ui';

function Item({ title, children }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={{ color: C.primary, fontWeight: '700', marginBottom: 2 }}>{title}</Text>
      <Text style={s.p}>{children}</Text>
    </View>
  );
}

export default function AboutScreen() {
  return (
    <View>
      <Card title="Principios de seguridad (triada CID)">
        <Item title="Confidencialidad">
          El texto se cifra con AES-256 en modo GCM. Sin la contraseña nadie puede leerlo, aunque lo vea o lo
          intercepte.
        </Item>
        <Item title="Integridad">
          GCM añade una etiqueta de autenticación de 128 bits: si se cambia un solo carácter del texto cifrado o de su
          cabecera, el descifrado falla. Además se calcula el SHA-256 del texto original para comprobarlo después.
        </Item>
        <Item title="Disponibilidad">
          La app funciona sin internet, guarda el historial cifrado en el teléfono y permite copiar un respaldo para
          recuperar la información en otro dispositivo con la misma contraseña.
        </Item>
      </Card>

      <Card title="Detalles técnicos">
        <Item title="Cifrado">AES-256-GCM, IV aleatorio de 96 bits distinto en cada cifrado.</Item>
        <Item title="Derivación de clave">
          PBKDF2-HMAC-SHA256 con {PBKDF2_ITERATIONS.toLocaleString()} iteraciones y sal aleatoria de 128 bits; frena
          los ataques de fuerza bruta y de diccionario.
        </Item>
        <Item title="Gestión de claves">
          La clave AES nunca se guarda: se deriva de la contraseña cada vez que se cifra o descifra y se borra de la
          memoria al terminar. La sal y el IV salen del generador aleatorio seguro del sistema.
        </Item>
        <Item title="Protección de datos en el móvil">
          El texto original y las contraseñas nunca se guardan; el portapapeles se limpia a los 60 segundos y la
          memoria de la clave derivada se sobrescribe después de usarla.
        </Item>
      </Card>

      <Card title="Buenas prácticas">
        <Text style={s.p}>• Usa contraseñas largas (frases de 4 o más palabras).</Text>
        <Text style={s.p}>• Comparte la contraseña por un canal distinto al del mensaje cifrado.</Text>
        <Text style={s.p}>• No olvides tu contraseña: sin ella los datos no se pueden recuperar.</Text>
      </Card>

      <Card title="Cuidado del medio ambiente">
        <Text style={s.p}>
          CryptoSegura procesa todo en el propio teléfono: no usa servidores ni transfiere datos, y por eso consume menos
          energía. El tema oscuro reduce el consumo en pantallas OLED, y la app evita imprimir información sensible en
          papel.
        </Text>
      </Card>

      <Text style={[s.small, { textAlign: 'center', marginBottom: 20 }]}>
        CryptoSegura v1.0 · Proyecto final de Seguridad Informática · ITQ
      </Text>
    </View>
  );
}
