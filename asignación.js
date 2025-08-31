// asignacion.js
import { db, collection, addDoc, getDocs, query, where, updateDoc, doc } from './firebase.js';

// Función para asignar tutores automáticamente
async function asignarTutores() {
    try {
        console.log("🔍 Iniciando asignación de tutores...");
        
        // 1. Obtener alumnos que necesitan tutoría
        const alumnosSnapshot = await getDocs(collection(db, "alumnos"));
        const alumnos = [];
        alumnosSnapshot.forEach((doc) => {
            alumnos.push({ id: doc.id, ...doc.data() });
        });
        
        // 2. Obtener tutores disponibles
        const tutoresSnapshot = await getDocs(collection(db, "tutores"));
        const tutores = [];
        tutoresSnapshot.forEach((doc) => {
            tutores.push({ id: doc.id, ...doc.data() });
        });
        
        console.log(`📊 Encontrados ${alumnos.length} alumnos y ${tutores.length} tutores`);
        
        // 3. Para cada alumno, buscar tutor compatible
        for (const alumno of alumnos) {
            if (alumno.tutorAsignado) continue; // Saltar si ya tiene tutor
            
            for (const materia of alumno.materias) {
                // Buscar tutor para esta materia
                const tutoresMateria = tutores.filter(tutor => 
                    tutor.materia === materia && tutor.disponible
                );
                
                if (tutoresMateria.length > 0) {
                    // Asignar el primer tutor disponible
                    const tutor = tutoresMateria[0];
                    await asignarTutorAlumno(alumno, tutor);
                    console.log(`✅ ${alumno.nombre} asignado a ${tutor.nombre} para ${materia}`);
                    break;
                }
            }
        }
        
        alert("🎉 Asignación de tutores completada!");
        location.reload(); // Recargar para ver cambios
    } catch (error) {
        console.error("❌ Error en asignación:", error);
        alert("Error en la asignación: " + error.message);
    }
}

async function asignarTutorAlumno(alumno, tutor) {
    // Crear sesión de tutoría
    await addDoc(collection(db, "tutorias"), {
        alumnoId: alumno.id,
        alumnoNombre: alumno.nombre,
        tutorId: tutor.id,
        tutorNombre: tutor.nombre,
        materia: alumno.materias[0],
        fecha: new Date().toISOString(),
        estado: "asignada"
    });
    
    // Marcar alumno como asignado
    await updateDoc(doc(db, "alumnos", alumno.id), {
        tutorAsignado: true,
        tutorId: tutor.id
    });
    
    // Actualizar disponibilidad del tutor si es necesario
    if (tutor.alumnosAsignados >= 5) { // Límite de 5 alumnos por tutor
        await updateDoc(doc(db, "tutores", tutor.id), {
            disponible: false
        });
    }
}

// Hacer la función global para el botón HTML
window.asignarTutores = asignarTutores;