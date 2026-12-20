package com.movanza.movanza.service;

import com.movanza.movanza.exception.FileStorageException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path uploadDir;

    public FileStorageService(@Value("${movanza.upload-dir}") String uploadDir) {
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }


    @PostConstruct
    public void createUploadDir() {
        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            throw new FileStorageException("No se pudo crear la carpeta de imágenes", e);
        }
    }


    public String store(MultipartFile file, String extension) {
        String fileName = UUID.randomUUID() + "." + extension;
        Path target = uploadDir.resolve(fileName);

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new FileStorageException("No se pudo guardar la imagen", e);
        }

        return fileName;
    }


    public void delete(String fileName) {
        Path target = uploadDir.resolve(fileName).normalize();

        if (!target.startsWith(uploadDir)) {
            throw new FileStorageException("Ruta de archivo inválida");
        }

        try {
            Files.deleteIfExists(target);
        } catch (IOException e) {
            throw new FileStorageException("No se pudo borrar la imagen", e);
        }
    }


    public Path getUploadDir() {
        return uploadDir;
    }
}