package com.unirooms.config;

import java.sql.Connection;
import java.sql.SQLException;

public class DatabaseConnectionTest {

    public static void main(String[] args) {

        try (Connection connection = DatabaseConnection.getConnection()) {

            System.out.println("Connexion à MySQL réussie !");

        } catch (SQLException e) {

            System.out.println("Échec de connexion à MySQL.");
            e.printStackTrace();
        }
    }
}