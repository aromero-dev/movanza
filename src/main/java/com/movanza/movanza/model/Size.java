package com.movanza.movanza.model;

import jakarta.persistence.*;

@Entity
@Table(name = "size")
public class Size {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private boolean isKids;

    public Size() {
    }

    public Size(String name, boolean isKids) {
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

    public void setName(String name) {
        this.name = name;
    }

    public boolean isKids() {
        return isKids;
    }
    public boolean getIsKids() {
        return isKids;
    }

    public void setKids(boolean kids) {
        this.isKids = kids;
    }


}