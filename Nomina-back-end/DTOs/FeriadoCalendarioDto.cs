namespace Nomina_back_end.DTOs;

public class FeriadoCalendarioDto
{
    public string FeriadoId { get; set; } = string.Empty;

    public string Nombre { get; set; } = string.Empty;

    // Fecha efectiva del feriado: yyyy-MM-dd
    public string Fecha { get; set; } = string.Empty;

    public bool PagoObligatorio { get; set; }

    public string Tipo { get; set; } = string.Empty;
}
