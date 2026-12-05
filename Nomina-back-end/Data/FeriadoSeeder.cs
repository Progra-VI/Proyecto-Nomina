
using System.Globalization;
using System.Text;
using MongoDB.Bson;
using MongoDB.Driver;
using Nomina_back_end.Entities;

namespace Nomina_back_end.Data;

public static class FeriadoSeeder
{
    public static async Task Sembrar(
        IMongoDatabase database,
        ILogger logger)
    {
        var coleccionAntigua =
            database.GetCollection<BsonDocument>("feriados");

        // 1. Migrar documentos que todavía utilizan el campo "fecha".
        var antiguos = await coleccionAntigua
            .Find(new BsonDocument("fecha",
                new BsonDocument("$exists", true)))
            .ToListAsync();

        foreach (var documento in antiguos)
        {
            var fechaTexto = documento.GetValue("fecha", "").AsString;
            var nombre = documento.GetValue("nombre", "").AsString;

            if (!DateTime.TryParse(
                fechaTexto,
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var fecha))
            {
                logger.LogWarning(
                    "No se pudo migrar el feriado {Nombre}: fecha inválida {Fecha}",
                    nombre, fechaTexto);
                continue;
            }

            var esAnoNuevo =
                Normalizar(nombre) == "ano nuevo" &&
                fecha.Month == 1 &&
                fecha.Day == 1;

           var nuevosCampos = new BsonDocument
            {
                { "nombre", esAnoNuevo ? "Año Nuevo" : nombre },
                { "tipo", esAnoNuevo ? "Oficial" : "Extraordinario" },
                { "reglaFecha", esAnoNuevo ? "Fija" : "Especifica" },
                {
                    "dia",
                    esAnoNuevo
                        ? (BsonValue)new BsonInt32(fecha.Day)
                        : BsonNull.Value
                },
                {
                    "mes",
                    esAnoNuevo
                        ? (BsonValue)new BsonInt32(fecha.Month)
                        : BsonNull.Value
                },
                {
                    "fechaEspecifica",
                    esAnoNuevo
                        ? (BsonValue)BsonNull.Value
                        : new BsonString(fecha.ToString("yyyy-MM-dd"))
                },
                {
                    "anioVigencia",
                    esAnoNuevo
                        ? (BsonValue)BsonNull.Value
                        : new BsonInt32(fecha.Year)
                },
                { "pagoObligatorio", esAnoNuevo },
                { "activo", true }
            };

            var actualizacion = new BsonDocument
            {
                { "$set", nuevosCampos },
                { "$unset", new BsonDocument("fecha", "") }
            };

            await coleccionAntigua.UpdateOneAsync(
                new BsonDocument("_id", documento["_id"]),
                actualizacion);

            logger.LogInformation(
                "Feriado antiguo migrado: {Nombre}", nombre);
        }

        // 2. Cargar los feriados oficiales que todavía no existen.
        var coleccion = database.GetCollection<Feriado>("feriados");

        var existentes = await coleccion.Find(_ => true).ToListAsync();

        var nuevos = new List<Feriado>
        {
            CrearFijo("Año Nuevo", 1, 1, true),
            CrearFijo("Día de Juan Santamaría", 11, 4, true),
            CrearMovil("Jueves Santo", ReglaFechaFeriado.JuevesSanto, true),
            CrearMovil("Viernes Santo", ReglaFechaFeriado.ViernesSanto, true),
            CrearFijo("Día del Trabajador", 1, 5, true),
            CrearFijo("Anexión del Partido de Nicoya", 25, 7, true),
            CrearFijo("Día de la Virgen de los Ángeles", 2, 8, false),
            CrearFijo("Día de la Madre", 15, 8, true),
            CrearFijo("Día de la Persona Negra y la Cultura Afrocostarricense", 31, 8, false),
            CrearFijo("Día de la Independencia", 15, 9, true),
            CrearFijo("Día de la Abolición del Ejército", 1, 12, false),
            CrearFijo("Navidad", 25, 12, true)
        };

        foreach (var feriado in nuevos)
        {
            var yaExiste = existentes.Any(f =>
                Normalizar(f.Nombre) == Normalizar(feriado.Nombre));

            if (yaExiste)
                continue;

            await coleccion.InsertOneAsync(feriado);
            logger.LogInformation(
                "Feriado oficial agregado: {Nombre}", feriado.Nombre);
        }

        logger.LogInformation("Carga de feriados finalizada.");
    }

    private static Feriado CrearFijo(
        string nombre, int dia, int mes, bool pagoObligatorio)
    {
        return new Feriado
        {
            Nombre = nombre,
            Tipo = TipoFeriado.Oficial,
            ReglaFecha = ReglaFechaFeriado.Fija,
            Dia = dia,
            Mes = mes,
            PagoObligatorio = pagoObligatorio,
            Activo = true
        };
    }

    private static Feriado CrearMovil(
        string nombre,
        ReglaFechaFeriado regla,
        bool pagoObligatorio)
    {
        return new Feriado
        {
            Nombre = nombre,
            Tipo = TipoFeriado.Oficial,
            ReglaFecha = regla,
            PagoObligatorio = pagoObligatorio,
            Activo = true
        };
    }

    private static string Normalizar(string texto)
    {
        var normalizado = texto.Normalize(NormalizationForm.FormD);

        var resultado = new string(normalizado
            .Where(c =>
                CharUnicodeInfo.GetUnicodeCategory(c) !=
                UnicodeCategory.NonSpacingMark)
            .ToArray());

        return resultado.Trim().ToLowerInvariant();
    }
}
