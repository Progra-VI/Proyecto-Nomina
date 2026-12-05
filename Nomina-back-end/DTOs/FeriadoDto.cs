
using System.ComponentModel.DataAnnotations;
using Nomina_back_end.Entities;

namespace Nomina_back_end.DTOs;

public class FeriadoDto
{
    public string? Id { get; set; }

    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string Nombre { get; set; } = string.Empty;

    public TipoFeriado Tipo { get; set; }

    public ReglaFechaFeriado ReglaFecha { get; set; }

    [Range(1, 31)]
    public int? Dia { get; set; }

    [Range(1, 12)]
    public int? Mes { get; set; }

    // Formato yyyy-MM-dd para feriados extraordinarios.
    [RegularExpression(
        @"^\d{4}-\d{2}-\d{2}$",
        ErrorMessage = "La fecha debe tener el formato yyyy-MM-dd."
    )]
    public string? FechaEspecifica { get; set; }

    [Range(1900, 2100)]
    public int? AnioVigencia { get; set; }

    public bool PagoObligatorio { get; set; }

    public bool Activo { get; set; } = true;
}
