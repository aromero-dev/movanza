package com.movanza.movanza.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "category")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private boolean isKids;

    public Category() {
    }

    public Category(String name, boolean isKids) {
        this.name = name;
        this.isKids = isKids;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }


    public boolean getIsKids() {
        return false;
    }

    public void setName(String name) {
        this.name = name;
    }

    public boolean isKids() {
        return isKids;
    }

    public void setKids(boolean kids) {
        this.isKids = kids;
    }


}