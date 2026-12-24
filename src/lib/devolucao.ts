const DIA = 864e5, SP = 3 * 36e5;
/** Art. 49 do CDC: 7 dias, sem contar o da compra. Vale até o fim do sétimo dia, no horário de Brasília. */
export const fimDoPrazo = (pagoEm: number) => (Math.floor((pagoEm - SP) / DIA) + 8) * DIA + SP;
/** Prazo que a lei dá para responder a pessoa (Decreto 7.962/2013). A tela e o e-mail prometem o mesmo. */
export const DIAS_PARA_RESPONDER = 5;
