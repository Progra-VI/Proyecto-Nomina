using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace Nomina_back_end.Entities;

public enum TipoFeriado
{
    Oficial,
    Extraordinario
}

public enum ReglaFechaFeriado
{
    Fija,
    JuevesSanto,
    ViernesSanto,
    Especifica
}

public class Feriado
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("nombre")]
    public string Nombre { get; set; } = string.Empty;

    [BsonElement("tipo")]
    [BsonRepresentation(BsonType.String)]
    public TipoFeriado Tipo { get; set; }

    [BsonElement("reglaFecha")]
    [BsonRepresentation(BsonType.String)]
    public ReglaFechaFeriado ReglaFecha { get; set; }

    [BsonElement("dia")]
    public int? Dia { get; set; }

    [BsonElement("mes")]
    public int? Mes { get; set; }

    // Formato yyyy-MM-dd. Se utiliza para feriados extraordinarios.
    [BsonElement("fechaEspecifica")]
    public string? FechaEspecifica { get; set; }

    [BsonElement("anioVigencia")]
    public int? AnioVigencia { get; set; }

    [BsonElement("pagoObligatorio")]
    public bool PagoObligatorio { get; set; }

    [BsonElement("activo")]
    public bool Activo { get; set; } = true;
}
