# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Kilnhollow har bara en variant.
#   . ios-linux/variant.sh [kilnclay]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-kilnclay}
case "$VARIANT" in
  kilnclay) APPNAMN=KilnClay; BUNDLE=io.eightbitcat.kilnclay; APPID=6846880461; NAMN="Kilnhollow"; SCHEMA=kilnclay ;;
  *) echo "okänd variant «$VARIANT» (kilnclay)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
